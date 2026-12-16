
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
import { searchLiveHotelAvailability } from "../services/hotelbedsSearchService.js";
import { resolveFlightDateExpression } from "../utils/flightDateResolver.js";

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

// ==========================================
// AIRPORT HELPERS
// ==========================================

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
    return {
      success: false,
      reason: "ambiguous",
      airports: byAirport,
    };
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
    return {
      success: false,
      reason: "ambiguous",
      airports: byCity,
    };
  }

  return { success: false, reason: "not_found" };
}

// ==========================================
// AI CHAT
// ==========================================

router.post("/chat", async (req, res) => {
  try {
    const {
      message,
      history = [],
      travelContext = null
    } = req.body;

    // ==========================================
    // CUSTOMER RECOGNITION
    // ==========================================

    let customerProfile = null;

    try {
      const token = req.cookies?.customerToken;

      if (token) {
        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET
        );

        if (
          decoded.role === "customer" &&
          decoded.customerId
        ) {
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

    // ==========================================
    // VALIDATE MESSAGE
    // ==========================================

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

    // ==========================================
    // VALIDATE CONVERSATION HISTORY
    // ==========================================

    if (!Array.isArray(history) || history.length > 8) {
      return res.status(400).json({
        success: false,
        error: "Invalid conversation history.",
      });
    }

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

    // ==========================================
    // LIVE TOUR PACKAGES FROM MONGODB
    // ==========================================

    const liveTourPackages = await Destination.find({})
      .sort({ createdAt: -1 })
      .limit(30)
      .select(
        "title location duration price description createdAt"
      )
      .lean();

    // ==========================================
    // LIVE VISA INFORMATION FROM MONGODB
    // ==========================================

    const liveVisaInformation = await VisaCountry.find({
      isPublished: true,
    })
      .sort({ country: 1 })
      .limit(200)
      .select(
        "country nationality visaStatus visaType permittedStay visaFee processingTime requirements notes sourceUrl lastVerifiedAt"
      )
      .lean();

    // ==========================================
    // EXTRACT TRAVEL BUDGET
    // ==========================================

    const budgetMatch = message.match(
      /(?:₦|NGN|N)\s*([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s*(?:naira|NGN)/i
    );

    const budget = budgetMatch
      ? Number(
          (budgetMatch[1] || budgetMatch[2]).replace(/,/g, "")
        )
      : null;

    // ==========================================
    // EXTRACT TRIP DURATION AND TRAVELLERS
    // ==========================================

    const daysMatch = message.match(/(\d+)\s*[- ]?days?/i);

    const peopleMatch = message.match(
      /(\d+)\s*(?:people|persons|travellers|travelers)/i
    );

    const days = daysMatch ? Number(daysMatch[1]) : 5;
    const travellers = peopleMatch
      ? Number(peopleMatch[1])
      : 1;

    // ==========================================
    // EXTRACT INTERESTS
    // ==========================================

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

    // ==========================================
    // DESTINATION RECOMMENDATIONS
    // ==========================================

    const recommendations = budget
      ? recommendDestinations({
          budget,
          days,
          travellers,
          interests,
        })
      : [];

    // ==========================================
    // WEBSITE DATA FOR GEMINI
    // ==========================================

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
          provider: "Hotelbeds",
          description:
            "Customers can search live hotel availability and rates through ViewTrip's direct Hotelbeds integration.",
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

    // ==========================================
    // BOOKING CALLBACK
    // ==========================================

    const saveBookingCallback = async () => {
      throw new Error(
        "Booking creation is not yet connected to the Viewtrip booking database."
      );
    };

    console.log("ViewTrip AI request received.");

    console.log(
      `MongoDB tour packages supplied to AI: ${liveTourPackages.length}`
    );

    // ==========================================
    // GEMINI RESPONSE
    // ==========================================

    // Validate and limit structured travel context from the frontend.
const safeTravelContext = {
  flight: null,
  hotel: null
};

if (travelContext && typeof travelContext === "object") {
  const flight = travelContext.flight;
  const hotel = travelContext.hotel;

  if (
    flight &&
    typeof flight === "object" &&
    flight.results &&
    typeof flight.results === "object"
  ) {
    safeTravelContext.flight = {
      search: flight.search || null,
      results: {
        ...flight.results,
        offers: Array.isArray(flight.results.offers)
          ? flight.results.offers.slice(0, 20)
          : []
      }
    };
  }

  if (
    hotel &&
    typeof hotel === "object" &&
    hotel.results &&
    typeof hotel.results === "object"
  ) {
    safeTravelContext.hotel = {
      search: hotel.search || null,
      results: {
        ...hotel.results,
        hotels: Array.isArray(hotel.results.hotels)
          ? hotel.results.hotels.slice(0, 10)
          : []
      }
    };
  }
}

    const aiResult = await generateTravelResponse({
  message,
  history: cleanHistory,
  websiteData,
  travelContext: safeTravelContext,
  saveBookingCallback
});

    // ==========================================
    // REAL HOTEL SEARCH THROUGH HOTELBEDS
    // ==========================================

    if (aiResult.hotelSearchRequest) {
      const hotelRequest = aiResult.hotelSearchRequest;

      console.log("Gemini requested a live Hotelbeds search.");

      console.log("Hotel search destination:", hotelRequest.destination);
      console.log("Hotel search country:", hotelRequest.countryCode);
      console.log("Hotel check-in:", hotelRequest.checkIn);
      console.log("Hotel check-out:", hotelRequest.checkOut);

      try {
        const hotelResult = await searchLiveHotelAvailability({
          destination: hotelRequest.destination,
          countryCode: hotelRequest.countryCode,
          checkIn: hotelRequest.checkIn,
          checkOut: hotelRequest.checkOut,
          adults: Number(hotelRequest.adults) || 1,
          rooms: Number(hotelRequest.rooms) || 1,
        });

        let answer;

        if (hotelResult.ambiguous) {
          answer =
            `I found multiple destinations matching ${hotelRequest.destination}. ` +
            "Please specify which destination you mean: " +
            hotelResult.matches
              .map((item) => item.name)
              .join(", ") +
            ".";
        } else if (!hotelResult.destinationFound) {
          answer =
            `I couldn't match ${hotelRequest.destination} to a Hotelbeds destination in ${hotelRequest.countryCode}. Please check the destination and country.`;
        } else {
          answer =
            `I've completed the Hotelbeds availability search for ${hotelResult.destination.name}. Check the hotel results below for the available options and rates.`;
        }

        return res.status(200).json({
          success: true,
          answer,
          recommendations,
          hotelResults: hotelResult,
          disclaimer:
            "Hotel search results are live availability information from Hotelbeds, not confirmed reservations. Availability and prices must be confirmed before booking.",
        });
      } catch (hotelError) {
        console.error(
          "ViewTrip Hotelbeds AI search failed:",
          hotelError.response?.status,
          hotelError.response?.data || hotelError.message
        );

        const providerStatus = Number(
          hotelError.response?.status ||
          hotelError.status ||
          0
        );

        const quotaExceeded =
          providerStatus === 403 &&
          /quota|limit|exceeded/i.test(
            JSON.stringify(
              hotelError.response?.data || hotelError.message
            )
          );

        const answer = quotaExceeded
          ? "Live hotel search is temporarily unavailable because the Hotelbeds API usage quota has been exhausted. Please try again when the provider quota resets."
          : "I couldn't complete the live hotel search through Hotelbeds right now. Please try again later.";

        return res.status(200).json({
          success: true,
          answer,
          recommendations,
          hotelResults: null,
          hotelSearchUnavailable: true,
        });
      }
    }

    // ==========================================
    // REAL FLIGHT SEARCH THROUGH TRAVELPORT
    // ==========================================

    if (aiResult.flightSearchRequest) {
      const flightRequest = aiResult.flightSearchRequest;

      const originResult = resolveAirport(
        flightRequest.origin
      );

      const destinationResult = resolveAirport(
        flightRequest.destination
      );

      // Handle unknown or ambiguous departure airport
      if (!originResult.success) {
        const answer =
          originResult.reason === "ambiguous"
            ? `Which departure airport do you mean? ${originResult.airports
                .map(
                  (airport) =>
                    `${airport.airport} (${airport.iata})`
                )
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
                .map(
                  (airport) =>
                    `${airport.airport} (${airport.iata})`
                )
                .join(", ")}.`
            : `I couldn't match "${flightRequest.destination}" to an airport in our directory. Please provide the airport name or three-letter airport code.`;

        return res.status(200).json({
          success: true,
          answer,
          recommendations,
          flightResults: null,
        });
      }

      
      // Resolve the customer's natural-language departure date.
      const dateResolution = resolveFlightDateExpression(
        flightRequest.dateExpression
      );

      if (!dateResolution.success) {
        const answer =
          dateResolution.reason === "past"
            ? `The departure date ${dateResolution.date} has already passed. Please choose a future travel date.`
            : "I couldn't understand that departure date. Please give me a clearer date, such as next Friday or the first Sunday of next month.";

        return res.status(200).json({
          success: true,
          answer,
          recommendations,
          flightResults: null,
          flightSearch: null,
        });
      }

      const resolvedDate = dateResolution.date;

      // Resolve an optional return date too.
      let resolvedReturnDate = null;

      if (flightRequest.returnDateExpression) {
        const returnResolution = resolveFlightDateExpression(
          flightRequest.returnDateExpression
        );

        if (!returnResolution.success) {
          const answer =
            returnResolution.reason === "past"
              ? `The return date ${returnResolution.date} has already passed. Please provide a future return date.`
              : "I couldn't understand your return date. Please clarify it.";

          return res.status(200).json({
            success: true,
            answer,
            recommendations,
            flightResults: null,
            flightSearch: null,
          });
        }

        resolvedReturnDate = returnResolution.date;

        if (resolvedReturnDate <= resolvedDate) {
          return res.status(200).json({
            success: true,
            answer:
              "Your return date must be after your departure date. Please provide another return date.",
            recommendations,
            flightResults: null,
            flightSearch: null,
          });
        }
      }

      const flightResult = await searchTravelportFlights({
        origin: originResult.airport.iata,
        destination: destinationResult.airport.iata,
        date: resolvedDate,
        returnDate: resolvedReturnDate || undefined,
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
    ? `I found ${flightResult.totalOffers} flight option(s) for ${routeName} on ${resolvedDate}. The prices and flight details below are from our Travelport search. Select an option to continue.`
    : `Travelport returned no available flight offers for ${routeName} on ${resolvedDate}. Try another date or route.`;

      const adults = Number(flightRequest.adults) || 1;
const children = Number(flightRequest.children) || 0;
const infants = Number(flightRequest.infants) || 0;

return res.status(200).json({
  success: true,
  answer,
  recommendations,
  flightResults: flightResult,

  flightSearch: {
    origin: originResult.airport.iata,
    destination: destinationResult.airport.iata,
    date: resolvedDate,
    returnDate: resolvedReturnDate,
    adults,
    children,
    infants,
    passengerCount: adults + children + infants,
    travelClass: flightRequest.travelClass || "Economy",
    tripType: resolvedReturnDate ? "roundtrip" : "oneway",
  },

  disclaimer:
    "Flight search results are not bookings. Prices and availability must be confirmed by repricing the selected flight.",
});
    }

    // ==========================================
    // NORMAL GEMINI RESPONSE
    // ==========================================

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
    } else if (
      errorStatus === 503 ||
      errorStatus === 502
    ) {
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
