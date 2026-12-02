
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


const searchFlightsTool = {
  name: "searchFlights",
  description:
    "Searches real available flights through ViewTrip's Travelport connection. Use only when the customer has supplied a confirmed departure airport, destination airport, departure date and passenger details. Never invent airport codes or dates. Ask the customer for missing or ambiguous details first.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      origin: {
  type: Type.STRING,
  description: "Departure city or airport name exactly as supplied by the customer",
},
destination: {
  type: Type.STRING,
  description: "Destination city or airport name exactly as supplied by the customer",
},
      date: {
        type: Type.STRING,
        description: "Departure date in YYYY-MM-DD format",
      },
      returnDate: {
        type: Type.STRING,
        description: "Optional return date in YYYY-MM-DD format",
      },
      adults: {
        type: Type.NUMBER,
        description: "Number of adult passengers",
      },
      children: {
        type: Type.NUMBER,
        description: "Number of child passengers",
      },
      infants: {
        type: Type.NUMBER,
        description: "Number of infant passengers",
      },
      travelClass: {
        type: Type.STRING,
        description: "Economy, PremiumEconomy, Business or First",
      },
    },
    required: ["origin", "destination", "date"],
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

FLIGHT SEARCH RULES:

1. When a customer requests actual flight availability,
   use the searchFlights function only after collecting
   the required details.

2. Required details are departure airport, destination
   airport and departure date.

3. Ask for missing details instead of guessing.

4. Never invent airport codes, flight schedules,
   airlines, prices or availability.

5. If a city has multiple airports, ask the customer
   which airport they prefer.

6. Default to one adult in Economy only when the
   customer has not specified otherwise.

7. A flight search is not a booking or ticket purchase.

8. Search results must come from Travelport.,

9. Use the airport directory supplied in WEBSITE DATA to identify airports.
10. Pass the customer's city or airport name to searchFlights. Do not invent IATA codes.
11. If a city has multiple airports, ask the customer to choose one before searching.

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
          functionDeclarations: [searchFlightsTool],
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

  // Handle real flight-search requests.
if (response.functionCalls?.length) {
  const call = response.functionCalls[0];

  if (call.name === "searchFlights") {
    return {
      reply: "I'm checking available flights for you.",
      bookingCreated: null,
      flightSearchRequest: call.args,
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
