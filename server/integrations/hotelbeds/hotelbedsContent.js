
import { hotelbedsRequest } from "./hotelbedsClient.js";

// ==========================================
// HOTEL CONTENT
// ==========================================

export async function getHotelbedsHotels({
  from = 1,
  to = 1000,
  language = "ENG",
  destinationCode,
  countryCode = "NG"
} = {}) {
  const start = Number(from);
  const end = Number(to);

  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 1 ||
    end < start ||
    end - start + 1 > 1000
  ) {
    throw new Error(
      "Invalid hotel content range. Maximum 1000 records per request."
    );
  }

  return hotelbedsRequest(
    "GET",
    "/hotel-content-api/1.0/hotels",
    undefined,
    {
      fields: "all",
      language,
      from: start,
      to: end,
      countryCode,
      ...(destinationCode ? { destinationCode } : {})
    }
  );
}

// ==========================================
// HOTEL DESTINATIONS
// ==========================================

export async function getHotelbedsDestinations({
  countryCodes = "NG",
  from = 1,
  to = 1000
} = {}) {
  const start = Number(from);
  const end = Number(to);

  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 1 ||
    end < start ||
    end - start + 1 > 1000
  ) {
    throw new Error("Invalid destination range. Maximum 1000 records per request.");
  }

  return hotelbedsRequest(
    "GET",
    "/hotel-content-api/1.0/locations/destinations",
    undefined,
    {
      fields: "all",
      language: "ENG",
      countryCodes,
      from: start,
      to: end
    }
  );
}
