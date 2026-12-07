
import {
  getHotelbedsDestinations,
  getHotelbedsHotels,
} from "../integrations/hotelbeds/hotelbedsContent.js";

import {
  searchHotelbedsAvailability,
} from "../integrations/hotelbeds/hotelbedsAvailability.js";

// ==========================================
// CONFIGURATION
// ==========================================

const CACHE_DURATION = 24 * 60 * 60 * 1000;
const MAX_HOTELS_PER_SEARCH = 100;
const MAX_DISPLAY_HOTELS = 10;

const destinationCache = new Map();
const hotelContentCache = new Map();

// ==========================================
// GENERAL HELPERS
// ==========================================

function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function getDestinationName(destination) {
  return destination?.name?.content || "";
}

function getHotelName(hotel) {
  return hotel?.name?.content || "";
}

function getCachedValue(cache, key) {
  const entry = cache.get(key);

  if (!entry) return null;

  if (Date.now() >= entry.expiresAt) {
    cache.delete(key);
    return null;
  }

  return entry.value;
}

function setCachedValue(cache, key, value) {
  cache.set(key, {
    value,
    expiresAt: Date.now() + CACHE_DURATION,
  });
}

function extractResults(response, key) {
  const results = response?.results || response;
  const value = results?.[key];

  return Array.isArray(value) ? value : [];
}

function toPositiveNumber(value) {
  const number = Number(value);

  return Number.isFinite(number) && number > 0
    ? number
    : null;
}

// ==========================================
// VERIFIED HOTELBEDS RATE NORMALIZER
// ==========================================

function normalizeAvailableHotels(availability, hotelContent) {
  const availableHotels =
    availability?.hotels?.hotels;

  if (!Array.isArray(availableHotels)) {
    return [];
  }

  const contentByCode = new Map(
    hotelContent.map((hotel) => [
      String(hotel.code),
      hotel,
    ])
  );

  return availableHotels
    .map((availableHotel) => {
      const hotelCode = String(availableHotel.code || "");
      const content = contentByCode.get(hotelCode);

      if (!content || !Array.isArray(availableHotel.rooms)) {
        return null;
      }

      const offers = [];

      for (const room of availableHotel.rooms) {
        if (!Array.isArray(room.rates)) continue;

        for (const rate of room.rates) {
          const rateKey = rate?.rateKey;
          const rateType = String(rate?.rateType || "")
            .toUpperCase();

          const price = toPositiveNumber(rate?.net);
          const allotment = toPositiveNumber(rate?.allotment);

          // No rate key, valid price, or available allotment:
          // this is not a displayable available offer.
          if (
            typeof rateKey !== "string" ||
            !rateKey.trim() ||
            !price ||
            !allotment
          ) {
            continue;
          }

          if (!["BOOKABLE", "RECHECK"].includes(rateType)) {
            continue;
          }

          offers.push({
            rateKey,
            rateType,
            price,
            currency: availableHotel.currency || null,
            allotment,
            roomCode: room.code || null,
            roomName: room.name || null,
            boardCode: rate.boardCode || null,
            boardName: rate.boardName || null,
            cancellationPolicies: Array.isArray(
              rate.cancellationPolicies
            )
              ? rate.cancellationPolicies
              : [],
            requiresCheckRate: rateType === "RECHECK",
          });
        }
      }

      if (!offers.length) return null;

      offers.sort((a, b) => a.price - b.price);

      return {
        code: hotelCode,
        name: availableHotel.name || getHotelName(content),
        categoryName: availableHotel.categoryName || null,
        destinationCode: availableHotel.destinationCode || null,
        countryCode: content.countryCode || null,
        address: content.address?.content || null,
        city: content.city?.content || null,
        images: Array.isArray(content.images)
          ? content.images
          : [],
        lowestPrice: offers[0].price,
        currency: offers[0].currency,
        offers,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.lowestPrice - b.lowestPrice);
}

// ==========================================
// DESTINATION LOOKUP
// ==========================================

export async function resolveHotelbedsDestination({
  destination,
  countryCode,
}) {
  const searchName = normalizeText(destination);
  const country = String(countryCode || "")
    .trim()
    .toUpperCase();

  if (!searchName || !/^[A-Z]{2}$/.test(country)) {
    throw new Error(
      "A destination and valid two-letter country code are required."
    );
  }

  let destinations = getCachedValue(
    destinationCache,
    country
  );

  if (!destinations) {
    const response = await getHotelbedsDestinations({
      countryCodes: country,
      from: 1,
      to: 1000,
    });

    destinations = extractResults(
      response,
      "destinations"
    );

    if (!destinations.length) {
      throw new Error(
        `Hotelbeds returned no destinations for country ${country}.`
      );
    }

    setCachedValue(
      destinationCache,
      country,
      destinations
    );
  }

  const exactMatch = destinations.find(
    (item) =>
      normalizeText(getDestinationName(item)) === searchName
  );

  if (exactMatch) return exactMatch;

  const partialMatches = destinations.filter((item) => {
    const name = normalizeText(getDestinationName(item));

    return (
      name.includes(searchName) ||
      searchName.includes(name)
    );
  });

  if (partialMatches.length === 1) {
    return partialMatches[0];
  }

  if (partialMatches.length > 1) {
    return {
      ambiguous: true,
      matches: partialMatches.slice(0, 10).map((item) => ({
        code: item.code,
        name: getDestinationName(item),
        countryCode: item.countryCode,
      })),
    };
  }

  return null;
}

// ==========================================
// HOTEL CONTENT LOOKUP
// ==========================================

export async function getHotelsForDestination({
  destinationCode,
  countryCode,
}) {
  const destination = String(destinationCode || "").trim();
  const country = String(countryCode || "")
    .trim()
    .toUpperCase();

  if (!destination || !/^[A-Z]{2}$/.test(country)) {
    throw new Error(
      "A valid Hotelbeds destination code and country code are required."
    );
  }

  const cacheKey = `${country}:${destination}`;

  let hotels = getCachedValue(
    hotelContentCache,
    cacheKey
  );

  if (!hotels) {
    const response = await getHotelbedsHotels({
      from: 1,
      to: 1000,
      language: "ENG",
      destinationCode: destination,
      countryCode: country,
    });

    hotels = extractResults(response, "hotels");

    if (!hotels.length) {
      throw new Error(
        `Hotelbeds returned no hotel content for destination ${destination}.`
      );
    }

    setCachedValue(
      hotelContentCache,
      cacheKey,
      hotels
    );
  }

  return hotels;
}

// ==========================================
// LIVE HOTEL AVAILABILITY
// ==========================================

export async function searchLiveHotelAvailability({
  destination,
  countryCode,
  checkIn,
  checkOut,
  adults = 1,
  rooms = 1,
}) {
  if (!checkIn || !checkOut) {
    throw new Error(
      "Check-in and check-out dates are required."
    );
  }

  const checkInDate = new Date(`${checkIn}T00:00:00Z`);
  const checkOutDate = new Date(`${checkOut}T00:00:00Z`);

  if (
    Number.isNaN(checkInDate.getTime()) ||
    Number.isNaN(checkOutDate.getTime()) ||
    checkOutDate <= checkInDate
  ) {
    throw new Error("Please provide valid hotel dates.");
  }

  if (
    !Number.isInteger(Number(adults)) ||
    Number(adults) < 1 ||
    Number(adults) > 9 ||
    !Number.isInteger(Number(rooms)) ||
    Number(rooms) < 1 ||
    Number(rooms) > 9
  ) {
    throw new Error(
      "Adults and rooms must each be between 1 and 9."
    );
  }

  const resolved = await resolveHotelbedsDestination({
    destination,
    countryCode,
  });

  if (!resolved) {
    return {
      success: true,
      destinationFound: false,
      hotels: [],
      totalAvailableHotels: 0,
      message: "Hotelbeds could not match that destination.",
    };
  }

  if (resolved.ambiguous) {
    return {
      success: true,
      destinationFound: true,
      ambiguous: true,
      matches: resolved.matches,
      hotels: [],
      totalAvailableHotels: 0,
      message: "Multiple destinations matched. Please clarify.",
    };
  }

  const contentHotels = await getHotelsForDestination({
    destinationCode: resolved.code,
    countryCode,
  });

  const selectedHotels = contentHotels.slice(
    0,
    MAX_HOTELS_PER_SEARCH
  );

  const hotelCodes = selectedHotels
    .map((hotel) => Number(hotel.code))
    .filter(
      (code) => Number.isInteger(code) && code > 0
    );

  if (!hotelCodes.length) {
    return {
      success: true,
      destinationFound: true,
      hotels: [],
      totalAvailableHotels: 0,
      message: "No valid hotel property codes were returned.",
    };
  }

  const availability = await searchHotelbedsAvailability({
    hotelCodes,
    checkIn,
    checkOut,
    adults: Number(adults),
    rooms: Number(rooms),
  });

  const verifiedHotels = normalizeAvailableHotels(
  availability,
  selectedHotels
);

// The normalizer sorts hotels by their lowest verified rate.
const hotels = verifiedHotels.slice(0, MAX_DISPLAY_HOTELS);

  return {
    success: true,
    provider: "Hotelbeds",
    destination: {
      code: resolved.code,
      name: getDestinationName(resolved),
      countryCode: resolved.countryCode,
    },
    checkIn,
    checkOut,
    adults: Number(adults),
    rooms: Number(rooms),
    requestedHotelCount: hotelCodes.length,
    totalAvailableHotels: verifiedHotels.length,
    displayedHotels: hotels.length,
    hotels,
    message: hotels.length
      ? `${hotels.length} hotels returned verified available rates.`
      : "Hotelbeds returned no verified available room rates for these dates.",
  };
}

// ==========================================
// CACHE MANAGEMENT
// ==========================================

export function clearHotelbedsSearchCache() {
  destinationCache.clear();
  hotelContentCache.clear();
}
