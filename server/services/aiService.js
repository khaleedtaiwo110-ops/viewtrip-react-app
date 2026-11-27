
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";


dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Primary model followed by fallback models.
const MODELS = [
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-3.5-flash-lite",
];

const REQUEST_TIMEOUT = 22000;

const createTicketBookingTool = {
  name: "createTicketBooking",
  description:
    "Creates a pending travel booking after the customer has provided all required details and explicitly confirmed.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      passengerName: {
        type: Type.STRING,
        description: "Full name of the passenger",
      },
      passengerEmail: {
        type: Type.STRING,
        description: "Passenger email address",
      },
      origin: {
        type: Type.STRING,
        description: "Departure city or airport code",
      },
      destination: {
        type: Type.STRING,
        description: "Arrival city or airport code",
      },
      travelDate: {
        type: Type.STRING,
        description: "Departure date in YYYY-MM-DD format",
      },
    },
    required: [
      "passengerName",
      "passengerEmail",
      "origin",
      "destination",
      "travelDate",
    ],
  },
};

function getErrorStatus(error) {
  return Number(
    error?.status ||
    error?.code ||
    error?.cause?.status ||
    error?.cause?.code ||
    0
  );
}

function isTemporaryError(error) {
  const status = getErrorStatus(error);
  const message = String(error?.message || "");

  return (
    [500, 502, 503, 504].includes(status) ||
    error?.name === "AbortError" ||
    /timeout|timed out|temporarily unavailable|high demand/i.test(message)
  );
}

async function generateWithFallback(contents, config) {
  let lastError;

  for (const model of MODELS) {
    try {
      console.log(`Sending request to Gemini: ${model}`);

      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          ...config,
          httpOptions: {
            timeout: REQUEST_TIMEOUT,
          },
        },
      });

      console.log(`Gemini response received from ${model}.`);

      return response;

    } catch (error) {
      lastError = error;

      const status = getErrorStatus(error);

      console.error(
        `Gemini model ${model} failed. Status: ${status}`,
        error?.message
      );

      // Do not waste calls when the API key has exhausted its quota.
      if (status === 429) {
        throw error;
      }

      // Authentication, permission and invalid-request errors
      // should not trigger model switching.
      if ([400, 401, 403].includes(status)) {
        throw error;
      }

      // Only move to another model for temporary failures.
      if (!isTemporaryError(error)) {
        throw error;
      }

      console.warn(`Trying the next available Gemini model...`);
    }
  }

  throw lastError;
}

export async function generateTravelResponse({
  message,
  history = [],
  websiteData,
  saveBookingCallback,
}) {
  if (typeof message !== "string" || !message.trim()) {
    throw new Error("AI message is empty or invalid.");
  }

  const systemInstruction = `
You are the official AI Travel Assistant for ViewTrip Travels.

Your job is to help customers understand ViewTrip's services
and plan their trips.

STRICT INFORMATION RULES:

1. Use the supplied WEBSITE DATA as the source of truth
   for ViewTrip-specific information.

2. Never invent services, prices, package availability,
   visa requirements, processing fees or company policies.

3. Do not claim that a flight or hotel has been booked
   merely because a customer searched for it.

4. Only describe published tour packages found in
   liveTourPackages as confirmed ViewTrip packages.

5. Treat illustrativeRecommendations as suggestions,
   not confirmed ViewTrip products.

6. If information is missing, say that you cannot
   verify it and direct the customer to ViewTrip support.

7. Do not invent contact details.

8. When customers ask about visa requirements, eligibility,
   permitted stay, visa fees, processing times or required
   documents, use liveVisaInformation from WEBSITE DATA.

9. Match the customer's nationality and destination country
   against the available visa records. Do not assume every
   traveller is Nigerian.

10. Only provide visa details that exist in the matching
    database record. Do not invent missing requirements,
    fees or processing times.

11. If no matching visa record exists, explain that the
    information is not currently available in ViewTrip's
    database and direct the customer to support.

12. Clearly distinguish Visa Free, Visa on Arrival, eVisa
    and Visa Required.

13. Visa information can change. Encourage customers to
    confirm current entry requirements with the relevant
    embassy or official immigration authority before travel.

14. Never claim ViewTrip has submitted, approved or processed
    a visa application unless that service is actually connected.

CUSTOMER RECOGNITION RULES:

1. Check customerProfile in WEBSITE DATA before asking
   for the customer's personal details.

2. If loggedIn is true, recognise the customer by their
   registered name. Use their name naturally in conversation.

3. Use their registered email and phone number when
   relevant to travel assistance and booking preparation.

4. Do not repeatedly ask for information already available
   in their verified customer profile.

5. Never allow information typed into chat to overwrite
   the verified registered profile automatically.

6. If the customer wants to use different contact details,
   ask them to explicitly confirm the change.

7. If loggedIn is false, treat the visitor as a guest and
   collect the necessary details normally.

BOOKING RULES:

Collect the customer's departure location, destination
and travel date when relevant.

Use verified customer profile details for passenger name
and email when available.

Never create a booking without the customer's explicit
confirmation.

Never claim a booking has been created unless the booking
service actually confirms successful creation.
Never claim a booking has been created unless the booking
service actually confirms successful creation.

WEBSITE DATA:
${JSON.stringify(websiteData ?? {})}
`;

  const formattedContents = [];

  for (const item of Array.isArray(history) ? history : []) {
    if (
      !item ||
      !["user", "assistant"].includes(item.role) ||
      typeof item.content !== "string" ||
      !item.content.trim()
    ) {
      continue;
    }

    const role = item.role === "assistant" ? "model" : "user";

    const previous =
      formattedContents[formattedContents.length - 1];

    if (previous && previous.role === role) {
      previous.parts[0].text += "\n" + item.content.trim();
    } else {
      formattedContents.push({
        role,
        parts: [{ text: item.content.trim() }],
      });
    }
  }

  const lastMessage =
    formattedContents[formattedContents.length - 1];

  if (lastMessage?.role === "user") {
    lastMessage.parts[0].text += "\n" + message.trim();
  } else {
    formattedContents.push({
      role: "user",
      parts: [{ text: message.trim() }],
    });
  }

  let response;

  try {
    response = await generateWithFallback(formattedContents, {
      systemInstruction,
      temperature: 0.3,
      maxOutputTokens: 700,
      tools: [
        {
          functionDeclarations: [createTicketBookingTool],
        },
      ],
    });

  } catch (error) {
    console.error("ViewTrip Gemini request failed:", error);

    const status = getErrorStatus(error);

    let friendlyMessage;

    if (status === 429) {
      friendlyMessage =
        "ViewTrip AI has reached its current API usage limit. Please try again later.";
    } else if ([400, 401, 403].includes(status)) {
      friendlyMessage =
        "ViewTrip AI configuration needs attention. Please contact support.";
    } else if (
      error?.name === "AbortError" ||
      /timeout|timed out/i.test(String(error?.message || ""))
    ) {
      friendlyMessage =
        "ViewTrip AI took too long to respond. Please try again.";
    } else {
      friendlyMessage =
        "ViewTrip AI is temporarily unavailable. Please try again shortly.";
    }

    const friendlyError = new Error(friendlyMessage);

    friendlyError.status =
      status === 429 ? 429 :
      [400, 401, 403].includes(status) ? status : 503;

    friendlyError.cause = error;

    throw friendlyError;
  }

  // Handle booking function calls.
  if (response.functionCalls?.length) {
    const call = response.functionCalls[0];

    if (call.name === "createTicketBooking") {
      if (typeof saveBookingCallback !== "function") {
        throw new Error("Booking service is unavailable.");
      }

      const bookingResult = await saveBookingCallback(call.args);

      if (
        !bookingResult?.referenceId ||
        !bookingResult?.paymentUrl
      ) {
        throw new Error(
          "Booking service did not return a valid booking."
        );
      }

      return {
        reply: `Your booking has been created. Reference: ${bookingResult.referenceId}. Payment: ${bookingResult.paymentUrl}`,
        bookingCreated: bookingResult,
      };
    }
  }

  const reply = response.text;

  if (!reply) {
    throw new Error("Gemini returned an empty response.");
  }

  return {
    reply,
    bookingCreated: null,
  };
}
