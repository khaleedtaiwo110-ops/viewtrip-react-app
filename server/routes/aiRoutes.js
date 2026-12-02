import express from "express";
import { generateTravelResponse } from "../services/aiService.js";
import { recommendDestinations } from "../services/destinationService.js";
import Destination from "../../tour/models/Destination.js";
import VisaCountry from "../models/VisaCountry.js";
import jwt from "jsonwebtoken";
import Customer from "../models/Customer.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { searchTravelportFlights } from "../services/travelportService.js";

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const airportFilePath = path.resolve(
  __dirname,
  "../../public/airports.json"
);

const airportDirectory = JSON.parse(
  fs.readFileSync(airportFilePath, "utf8")
);

function normalizeAirportName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function resolveAirport(value) {
  const input = normalizeAirportName(value);

  if (!input) {
    return { success: false, reason: "missing" };
  }

  // Exact IATA code
  const byCode = airportDirectory.filter(
    (airport) =>
      normalizeAirportName(airport.iata) === input
  );

  if (byCode.length === 1) {
    return { success: true, airport: byCode[0] };
  }

  // Exact airport name
  const byAirport = airportDirectory.filter(
    (airport) =>
      normalizeAirportName(airport.airport) === input
  );

  if (byAirport.length === 1) {
    return { success: true, airport: byAirport[0] };
  }

  if (byAirport.length > 1) {
    return { success: false, reason: "ambiguous", airports: byAirport };
  }

  // Exact city name
  const byCity = airportDirectory.filter(
    (airport) =>
      normalizeAirportName(airport.city) === input
  );

  if (byCity.length === 1) {
    return { success: true, airport: byCity[0] };
  }

  if (byCity.length > 1) {
    return { success: false, reason: "ambiguous", airports: byCity };
  }

  return { success: false, reason: "not_found" };
}

router.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    // Identify logged-in customer, if available
let customerProfile = null;

try {
  const token = req.cookies?.customerToken;

  if (token) {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role === "customer" && decoded.customerId) {
      const customer = await Customer.findById(
        decoded.customerId
      ).select("name email phone");

      if (customer) {
        customerProfile = {
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
        };
      }
    }
  }
} catch (error) {
  console.log("AI customer recognition unavailable.");
}

    // Validate message
    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        error: "Please enter a valid travel request.",
      });
    }

    // Validate conversation history
    if (!Array.isArray(history) || history.length > 8) {
      return res.status(400).json({
        success: false,
        error: "Invalid conversation history.",
      });
    } 
    // Keep history in one consistent format.
    // aiService.js will convert assistant to Gemini's model role.
    const cleanHistory = history
      .filter(
        (item) =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string" &&
          item.content.trim().length > 0
      )
      .slice(-8)
      .map((item) => ({
        role: item.role,
        content: item.content.trim().slice(0, 2000),
      }));

    // Retrieve actual published tour packages from MongoDB
    const liveTourPackages = await Destination.find({})
      .sort({ createdAt: -1 })
      .limit(30)
      .select("title location duration price description createdAt")
      .lean();

    // Retrieve published visa information from MongoDB
    const liveVisaInformation = await VisaCountry.find({
      isPublished: true,
    })
      .sort({ country: 1 })
      .limit(200)
      .select(
        "country nationality visaStatus visaType permittedStay visaFee processingTime requirements notes sourceUrl lastVerifiedAt"
      )
     .lean();  
    // Extract travel budget
    const budgetMatch = message.match(
      /(?:₦|NGN|N)\s*([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s*(?:naira|NGN)/i
    );

    const budget = budgetMatch
      ? Number(
          (budgetMatch[1] || budgetMatch[2]).replace(/,/g, "")
        )
      : null;

    // Extract trip duration and travellers
    const daysMatch = message.match(/(\d+)\s*[- ]?days?/i);

    const peopleMatch = message.match(
      /(\d+)\s*(?:people|persons|travellers|travelers)/i
    );

    const days = daysMatch ? Number(daysMatch[1]) : 5;
    const travellers = peopleMatch ? Number(peopleMatch[1]) : 1;

    // Extract interests
    const interestWords = [
      "beach",
      "romantic",
      "nightlife",
      "culture",
      "adventure",
      "nature",
      "relaxation",
      "food",
    ];

    const interests = interestWords.filter((word) =>
      message.toLowerCase().includes(word)
    );

    // Generate illustrative destination recommendations
    const recommendations = budget
      ? recommendDestinations({
          budget,
          days,
          travellers,
          interests,
        })
      : [];

    // Actual information supplied to Gemini
    const websiteData = {

      airports: airportDirectory.map((airport) => ({
  city: airport.city,
  airport: airport.airport,
  iata: airport.iata,
  country: airport.country,
})),

  company: "Viewtrip Travels",

  customerProfile: customerProfile
    ? {
        loggedIn: true,
        ...customerProfile,
      }
    : {
        loggedIn: false,
      },

  supportEmail: "support@viewtriptravels.com",

  services: {
    flights: {
      available: true,
      description:
        "Customers can search for real flights using ViewTrip's Travelport GDS integration.",
    },

    hotels: {
      available: true,
      description:
        "Customers can search for hotels by destination, check-in date, check-out date and number of guests.",
    },

    tours: {
      available: true,
      description:
        "ViewTrip displays published tour packages retrieved from its database.",
    },

    visa: {
      available: true,
      websiteSectionAvailable: true,
      description:
        "ViewTrip provides visa information retrieved from its database.",
    },
  },

  liveTourPackages,
  liveVisaInformation,
  illustrativeRecommendations: recommendations,
};

    // Booking creation is not connected yet.
    // Never report a booking as successful when it has not been saved.
    const saveBookingCallback = async () => {
      throw new Error(
        "Booking creation is not yet connected to the Viewtrip booking database."
      );
    };

    console.log("ViewTrip AI request received.");
    console.log(
      `MongoDB tour packages supplied to AI: ${liveTourPackages.length}`
    );

    const aiResult = await generateTravelResponse({
      message: message.trim(),
      history: cleanHistory,
      websiteData,
      saveBookingCallback,
    });

    // ==========================================
// REAL FLIGHT SEARCH THROUGH TRAVELPORT
// ==========================================

if (aiResult.flightSearchRequest) {
  const flightRequest = aiResult.flightSearchRequest;

  const originResult = resolveAirport(flightRequest.origin);
  const destinationResult = resolveAirport(flightRequest.destination);

  // Handle unknown or ambiguous departure airport
  if (!originResult.success) {
    const answer =
      originResult.reason === "ambiguous"
        ? `Which departure airport do you mean? ${originResult.airports
            .map((airport) => `${airport.airport} (${airport.iata})`)
            .join(", ")}.`
        : `I couldn't match "${flightRequest.origin}" to an airport in our directory. Please provide the airport name or three-letter airport code.`;

    return res.status(200).json({
      success: true,
      answer,
      recommendations,
      flightResults: null,
    });
  }

  // Handle unknown or ambiguous destination airport
  if (!destinationResult.success) {
    const answer =
      destinationResult.reason === "ambiguous"
        ? `Which destination airport do you prefer? ${destinationResult.airports
            .map((airport) => `${airport.airport} (${airport.iata})`)
            .join(", ")}.`
        : `I couldn't match "${flightRequest.destination}" to an airport in our directory. Please provide the airport name or three-letter airport code.`;

    return res.status(200).json({
      success: true,
      answer,
      recommendations,
      flightResults: null,
    });
  }

  const flightResult = await searchTravelportFlights({
    origin: originResult.airport.iata,
    destination: destinationResult.airport.iata,
    date: flightRequest.date,
    returnDate: flightRequest.returnDate || undefined,
    adults: Number(flightRequest.adults) || 1,
    children: Number(flightRequest.children) || 0,
    infants: Number(flightRequest.infants) || 0,
    travelClass: flightRequest.travelClass || "Economy",
  });

  const routeName =
    `${originResult.airport.city} (${originResult.airport.iata}) to ` +
    `${destinationResult.airport.city} (${destinationResult.airport.iata})`;

  const answer =
    flightResult.totalOffers > 0
      ? `I found ${flightResult.totalOffers} flight option(s) for ${routeName} on ${flightRequest.date}. The prices and flight details below are from our Travelport search. Select an option to continue.`
      : `Travelport returned no available flight offers for ${routeName} on ${flightRequest.date}. Try another date or route.`;

  return res.status(200).json({
    success: true,
    answer,
    recommendations,
    flightResults: flightResult,
    disclaimer:
      "Flight search results are not bookings. Prices and availability must be confirmed by repricing the selected flight.",
  });
}

    return res.status(200).json({
      success: true,
      answer: aiResult.reply,
      recommendations,
      bookingDetails: aiResult.bookingCreated || null,
      disclaimer:
        "Destination recommendations are illustrative estimates. Published tour package details are retrieved from ViewTrip's database. Flights are managed via ViewTrip GDS.",
    });
  } catch (error) {
    console.error("ViewTrip AI error:", error);

    const errorStatus = Number(error.status || error.code);
    const timedOut = /timed out/i.test(error.message || "");

    let statusCode = 500;
    let userMessage =
      "Sorry, ViewTrip AI could not process your request. Please try again.";

    if (errorStatus === 429) {
      statusCode = 429;
      userMessage =
        "ViewTrip AI is receiving too many requests. Please try again shortly.";
    } else if (errorStatus === 503 || errorStatus === 502) {
      statusCode = 503;
      userMessage =
        "ViewTrip AI is temporarily unavailable. Please try again shortly.";
    } else if (timedOut) {
      statusCode = 504;
      userMessage =
        "ViewTrip AI is taking too long to respond. Please try again.";
    }

    return res.status(statusCode).json({
      success: false,
      error: userMessage,
    });
  }
});

export default router;
