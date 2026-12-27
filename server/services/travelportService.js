
import axios from "axios";
import https from "https";
import { normalizeTravelportResponse } from "../utils/travelportNormalizer.js";

const REQUEST_TIMEOUT = 60000;
const AUTH_TIMEOUT = 30000;
const MAX_PASSENGERS = 9;

const cabinMap = {
  economy: "Economy",
  premiumeconomy: "PremiumEconomy",
  business: "Business",
  first: "First",
};

const httpsAgent = new https.Agent({
  keepAlive: true,
  rejectUnauthorized: true,
});

export const asArray = (value) => {
  if (Array.isArray(value)) return value;
  return value == null ? [] : [value];
};

export const getEnvironment = () =>
  String(process.env.TRAVELPORT_ENV || "test")
    .trim()
    .toLowerCase();

export const getBaseUrl = () => {
  const defaultUrl =
    getEnvironment() === "production"
      ? "https://api.travelport.net/11/air"
      : "https://api.pp.travelport.net/11/air";

  return (
    process.env.TRAVELPORT_BASE_URL || defaultUrl
  ).replace(/\/+$/, "");
};

const getAuthUrl = () => {
  const defaultUrl =
    getEnvironment() === "production"
      ? "https://auth.travelport.net/oauth/token"
      : "https://auth.pp.travelport.net/oauth/token";

  return process.env.TRAVELPORT_AUTH_URL || defaultUrl;
};

const getTravelportHeaders = (
  accessToken,
  tracePrefix = "ViewTrip"
) => ({
  Authorization: `Bearer ${accessToken}`,
  "Content-Type": "application/json",
  Accept: "application/json",
  "Accept-Encoding": "gzip, deflate",
  "TVP-PCC-Core": process.env.TRAVELPORT_PCC || "7K99_1G",
  TraceId: `${tracePrefix}_${Date.now()}`,
});

// ==========================================
// OAUTH TOKEN MANAGEMENT
// ==========================================

let travelportToken = null;
let travelportTokenExpiresAt = 0;
let tokenRequestInFlight = null;

const clearTravelportToken = () => {
  travelportToken = null;
  travelportTokenExpiresAt = 0;
};

export async function getTravelportToken(forceRefresh = false) {
  const now = Date.now();

  if (forceRefresh) {
    clearTravelportToken();
  }

  if (
    travelportToken &&
    now < travelportTokenExpiresAt - 5 * 60 * 1000
  ) {
    return travelportToken;
  }

  if (tokenRequestInFlight) {
    return tokenRequestInFlight;
  }

  tokenRequestInFlight = (async () => {
    try {
      const requiredCredentials = [
        "TRAVELPORT_USERNAME",
        "TRAVELPORT_PASSWORD",
        "TRAVELPORT_CLIENT_ID",
        "TRAVELPORT_CLIENT_SECRET",
      ];

      const missingCredentials = requiredCredentials.filter(
        (key) => !process.env[key]
      );

      if (missingCredentials.length > 0) {
        throw new Error(
          `Missing Travelport environment variables: ${missingCredentials.join(", ")}`
        );
      }

      const params = new URLSearchParams();

      params.append("grant_type", "password");
      params.append("username", process.env.TRAVELPORT_USERNAME);
      params.append("password", process.env.TRAVELPORT_PASSWORD);
      params.append("client_id", process.env.TRAVELPORT_CLIENT_ID);
      params.append("client_secret", process.env.TRAVELPORT_CLIENT_SECRET);

      const response = await axios.post(getAuthUrl(), params, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: AUTH_TIMEOUT,
      });

      if (!response.data?.access_token) {
        throw new Error(
          "Travelport authentication did not return an access token."
        );
      }

      travelportToken = response.data.access_token;

      const expiresIn = Number(response.data.expires_in) || 86400;

      travelportTokenExpiresAt =
        Date.now() + expiresIn * 1000;

      console.log("Travelport OAuth token acquired.");

      return travelportToken;
    } catch (error) {
      clearTravelportToken();

      console.error("Travelport authentication failed:", {
        message: error.message,
        status: error.response?.status,
        response: error.response?.data,
      });

      throw new Error("Failed to authenticate with Travelport.");
    } finally {
      tokenRequestInFlight = null;
    }
  })();

  return tokenRequestInFlight;
}

// ==========================================
// SHARED TRAVELPORT POST
// ==========================================

export async function travelportPost(
  endpoint,
  payload,
  tracePrefix = "ViewTrip"
) {
  let accessToken = await getTravelportToken();

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await axios.post(endpoint, payload, {
        httpsAgent,
        timeout: REQUEST_TIMEOUT,
        headers: getTravelportHeaders(accessToken, tracePrefix),
      });
    } catch (error) {
      if (error.response?.status === 401 && attempt === 0) {
        console.warn(
          "Travelport returned 401. Refreshing OAuth token."
        );

        accessToken = await getTravelportToken(true);
        continue;
      }

      throw error;
    }
  }

  throw new Error(
    "Travelport request failed after authentication retry."
  );
}

// ==========================================
// VALIDATION HELPERS
// ==========================================

const isValidDate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const getTodayInLagos = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const dateParts = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
};

const isPastDate = (value) => value < getTodayInLagos();

const parsePassengerCount = (value, defaultValue) => {
  const parsed = Number(value ?? defaultValue);
  return Number.isInteger(parsed) ? parsed : NaN;
};

const getPassengerCriteria = (adults, children, infants) => {
  const passengers = [];

  if (adults > 0) {
    passengers.push({
      "@type": "PassengerCriteria",
      number: adults,
      passengerTypeCode: "ADT",
    });
  }

  if (children > 0) {
    passengers.push({
      "@type": "PassengerCriteria",
      number: children,
      passengerTypeCode: "CHD",
    });
  }

  if (infants > 0) {
    passengers.push({
      "@type": "PassengerCriteria",
      number: infants,
      passengerTypeCode: "INF",
    });
  }

  return passengers;
};

export const getProviderMessages = (response) => {
  const result =
    response?.Result ||
    response?.CatalogProductOfferingsResponse?.Result ||
    {};

  return {
    errors: asArray(result.Error).filter(Boolean),
    warnings: asArray(result.Warning).filter(Boolean),
  };
};

export const getSafeErrorMessage = (error) => {
  const data = error.response?.data;

  const providerError = asArray(
    data?.Result?.Error ||
    data?.OfferListResponse?.Result?.Error
  )[0];

  return (
    providerError?.Message ||
    data?.error_description ||
    data?.message ||
    error.message ||
    "Travelport request failed."
  );
};

const isNoOffersError = (errors) =>
  errors.some((error) => {
    const message = String(
      error?.Message || error?.message || ""
    ).toUpperCase();

    return (
      message.includes("NO OFFERS FOUND") ||
      String(error?.SourceCode || "") === "9000"
    );
  });

// ==========================================
// SEARCH FLIGHTS
// Shared by the flight page and ViewTrip AI
// ==========================================

export async function searchTravelportFlights({
  origin,
  destination,
  date,
  returnDate = null,
  tripType = "oneway",
  legs = [],
  flexibleDates = false,
  adults = 1,
  children = 0,
  infants = 0,
  travelClass = "Economy",
}) {
  const isMultiCity = tripType === "multicity";

  // ==========================================
  // BUILD ITINERARY LEGS
  // ==========================================

  let itineraryLegs = [];

  if (isMultiCity) {
    if (!Array.isArray(legs) || legs.length < 2 || legs.length > 6) {
      throw new Error(
        "Multi-city searches require between two and six flight legs."
      );
    }

    itineraryLegs = legs.map((leg) => ({
      origin: String(leg?.origin || "").trim().toUpperCase(),
      destination: String(leg?.destination || "").trim().toUpperCase(),
      date: String(leg?.date || "").trim(),
    }));
  } else {
    itineraryLegs = [
      {
        origin: String(origin || "").trim().toUpperCase(),
        destination: String(destination || "").trim().toUpperCase(),
        date: String(date || "").trim(),
      },
    ];

    if (returnDate) {
      itineraryLegs.push({
        origin: itineraryLegs[0].destination,
        destination: itineraryLegs[0].origin,
        date: String(returnDate).trim(),
      });
    }
  }
  if (
    !isMultiCity &&
    returnDate &&
    returnDate <= date
  ) {
    throw new Error(
      "Return date must be after the departure date."
    );
  }

  // ==========================================
  // VALIDATE ITINERARY
  // ==========================================

  for (let index = 0; index < itineraryLegs.length; index++) {
    const leg = itineraryLegs[index];

    if (!leg.origin || !leg.destination || !leg.date) {
      throw new Error(
        `Flight leg ${index + 1} is missing an airport or travel date.`
      );
    }

    if (
      !/^[A-Z]{3}$/.test(leg.origin) ||
      !/^[A-Z]{3}$/.test(leg.destination)
    ) {
      throw new Error(
        `Flight leg ${index + 1} must use three-letter IATA airport codes.`
      );
    }

    if (leg.origin === leg.destination) {
      throw new Error(
        `Flight leg ${index + 1} cannot have the same origin and destination.`
      );
    }

    if (!isValidDate(leg.date)) {
      throw new Error(
        `Flight leg ${index + 1} has an invalid date. Use YYYY-MM-DD.`
      );
    }

    if (isPastDate(leg.date)) {
      throw new Error(
        `Flight leg ${index + 1} cannot have a travel date in the past.`
      );
    }

    if (index > 0) {
      const previousLeg = itineraryLegs[index - 1];

      if (previousLeg.destination !== leg.origin) {
        throw new Error(
          `Flight leg ${index + 1} must depart from the previous leg's destination (${previousLeg.destination}).`
        );
      }

      if (leg.date < previousLeg.date) {
        throw new Error(
          "Each connecting flight date must be the same as or later than the previous flight date."
        );
      }
    }
  }

  if (flexibleDates && itineraryLegs.length > 2) {
    throw new Error(
      "Travelport flexible-date search supports a maximum of two flight legs."
    );
  }

  // ==========================================
  // VALIDATE PASSENGERS
  // ==========================================

  const adultCount = parsePassengerCount(adults, 1);
  const childCount = parsePassengerCount(children, 0);
  const infantCount = parsePassengerCount(infants, 0);

  const totalPassengers =
    adultCount + childCount + infantCount;

  if (
    adultCount < 1 ||
    childCount < 0 ||
    infantCount < 0 ||
    !Number.isInteger(totalPassengers) ||
    totalPassengers > MAX_PASSENGERS ||
    infantCount > adultCount
  ) {
    throw new Error(
      "Invalid passenger counts. At least one adult is required, maximum nine passengers, and infants cannot exceed adults."
    );
  }

  // ==========================================
  // VALIDATE CABIN
  // ==========================================

  const cabinKey = String(travelClass)
    .replace(/\s/g, "")
    .toLowerCase();

  const cabin = cabinMap[cabinKey];

  if (!cabin) {
    throw new Error(
      "Invalid travel class. Use Economy, PremiumEconomy, Business or First."
    );
  }

  // ==========================================
  // BUILD TRAVELPORT SEARCH CRITERIA
  // ==========================================

  const today = getTodayInLagos();

  const searchCriteriaFlight = itineraryLegs.map((leg) => {
    const criteria = {
      "@type": "SearchCriteriaFlight",
      departureDate: leg.date,
      From: { value: leg.origin },
      To: { value: leg.destination },
    };

    if (flexibleDates) {
      const departureTime = new Date(
        `${leg.date}T00:00:00.000Z`
      ).getTime();

      const todayTime = new Date(
        `${today}T00:00:00.000Z`
      ).getTime();

      const daysUntilDeparture = Math.floor(
        (departureTime - todayTime) / 86400000
      );

      const daysBefore = Math.min(
        3,
        Math.max(0, daysUntilDeparture - 1)
      );

      if (daysBefore > 0) {
        criteria.daysBeforeDeparture = daysBefore;
      }

      criteria.daysAfterDeparture = 3;
    }

    return criteria;
  });

  // ==========================================
  // BUILD SEARCH PAYLOAD
  // ==========================================

  const searchPayload = {
    "@type": "CatalogProductOfferingsQueryRequest",
    CatalogProductOfferingsRequest: {
      "@type": "CatalogProductOfferingsRequestAir",
      contentSourceList: ["GDS"],
      offersPerPage: 50,
      maxNumberOfUpsellsToReturn:
        itineraryLegs.length >= 4
          ? 1
          : itineraryLegs.length === 3
            ? 2
            : 4,
      PassengerCriteria: getPassengerCriteria(
        adultCount,
        childCount,
        infantCount
      ),
      SearchCriteriaFlight: searchCriteriaFlight,
      SearchModifiersAir: {
        "@type": "SearchModifiersAir",
        CabinPreference: [
          {
            "@type": "CabinPreference",
            preferenceType: "Preferred",
            cabins: [cabin],
          },
        ],
      },
      PricingModifiersAir: {
        "@type": "PricingModifiersAir",
        currencyCode: "NGN",
      },
      CustomResponseModifiersAir: {
        "@type": "CustomResponseModifiersAir",
        SearchRepresentation: "Journey",
        includeFullPenaltyDisclosureInd: true,
      },
    },
  };

  // Flexible dates require Travelport Premium Flex authorization.
  const endpointSuffix = flexibleDates
    ? "/catalog/search/catalogproductofferings/premiumflex"
    : "/catalog/search/catalogproductofferings";

  const endpoint = `${getBaseUrl()}${endpointSuffix}`;

  const response = await travelportPost(
    endpoint,
    searchPayload,
    "ViewTrip_Search"
  );

  if (process.env.TRAVELPORT_DEBUG === "true") {
    console.log(
      "RAW TRAVELPORT SEARCH RESPONSE:",
      JSON.stringify(response.data, null, 2)
    );
  }

  // ==========================================
  // NORMALIZE RESPONSE
  // ==========================================

  const normalized = normalizeTravelportResponse(response.data);

  const { errors, warnings } = getProviderMessages(
    normalized.result
  );

  const offers = normalized.offers || [];

  console.log(
    `Travelport returned ${offers.length} fare offers for ${itineraryLegs.length} itinerary leg(s).`
  );

  return {
    success:
      offers.length > 0 && !isNoOffersError(errors),
    provider: "Travelport",
    search: {
      tripType,
      origin: itineraryLegs[0].origin,
      destination:
        itineraryLegs[itineraryLegs.length - 1].destination,
      departureDate: itineraryLegs[0].date,
      returnDate:
        itineraryLegs.length === 2 && !isMultiCity
          ? itineraryLegs[1].date
          : null,
      legs: itineraryLegs,
      flexibleDates: Boolean(flexibleDates),
      adults: adultCount,
      children: childCount,
      infants: infantCount,
      cabin,
    },
    transactionId: normalized.transactionId,
    identifier: normalized.identifier,
    totalOffers: offers.length,
    offers,
    warnings,
    errors,
    message:
      offers.length === 0 || isNoOffersError(errors)
        ? flexibleDates
          ? "No flexible-date flights were found. Flexible-date access may also need to be activated by Travelport for your PCC."
          : "No available flight found. Try modifying the date or route."
        : null,
  };
}