
import Hotel from "../../models/Hotel.js";
import { getHotelbedsHotels } from "./hotelbedsContent.js";

// Shared Hotelbeds response normalizer.
// This does not save anything to MongoDB.
export function normalizeHotel(hotel) {
  return {
    provider: "Hotelbeds",
    providerCode: String(hotel.code),

    name: hotel.name?.content || "Unnamed hotel",
    description: hotel.description?.content || "",

    countryCode: hotel.countryCode || "",
    stateCode: hotel.stateCode || "",
    destinationCode: hotel.destinationCode || "",
    zoneCode: hotel.zoneCode ?? null,

    city: hotel.city?.content || "",
    address: hotel.address?.content || "",
    street: hotel.address?.street || "",
    addressNumber: hotel.address?.number || "",

    coordinates: {
      latitude: hotel.coordinates?.latitude ?? null,
      longitude: hotel.coordinates?.longitude ?? null
    },

    categoryCode: hotel.categoryCode || "",
    categoryGroupCode: hotel.categoryGroupCode || "",
    accommodationTypeCode: hotel.accommodationTypeCode || "",

    segmentCodes: hotel.segmentCodes || [],

    email: hotel.email || "",
    phones: hotel.phones || [],

    rooms: hotel.rooms || [],
    facilities: hotel.facilities || [],
    images: hotel.images || [],

    giataCode: hotel.giataCode ?? null,
    ranking: hotel.ranking ?? null,
    starCategory: hotel.S2C || "",

    supplierLastUpdate: hotel.lastUpdate || ""
  };
}

// Imports a maximum of 10 hotels for one destination.
// Exactly one Hotelbeds content request is made per call.
export async function syncHotelbedsDestination({
  destinationCode,
  countryCode = "NG",
  maxHotels = 10
}) {
  if (!destinationCode) {
    throw new Error("A destinationCode is required.");
  }

  const normalizedDestination = String(destinationCode)
    .trim()
    .toUpperCase();

  const normalizedCountry = String(countryCode)
    .trim()
    .toUpperCase();

  const limit = Number(maxHotels);

  if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
    throw new Error("maxHotels must be a whole number between 1 and 10.");
  }

  // One request only: records 1 through the requested limit.
  const response = await getHotelbedsHotels({
    from: 1,
    to: limit,
    destinationCode: normalizedDestination,
    countryCode: normalizedCountry
  });

  const hotels = Array.isArray(response.hotels)
    ? response.hotels
    : [];

  const operations = hotels
    .filter(hotel => hotel.code && hotel.name?.content)
    .map(hotel => {
      const normalized = normalizeHotel(hotel);

      return {
        updateOne: {
          filter: {
            provider: "Hotelbeds",
            providerCode: normalized.providerCode
          },
          update: {
            $set: {
              ...normalized,
              rawContent: hotel,
              lastSyncedAt: new Date(),
              isActive: true
            }
          },
          upsert: true
        }
      };
    });

  let upserted = 0;
  let modified = 0;

  if (operations.length > 0) {
    const result = await Hotel.bulkWrite(operations, {
      ordered: false
    });

    upserted = result.upsertedCount || 0;
    modified = result.modifiedCount || 0;
  }

  return {
    provider: "Hotelbeds",
    countryCode: normalizedCountry,
    destinationCode: normalizedDestination,
    requestedLimit: limit,
    totalFromProvider: Number(response.total || 0),
    fetched: hotels.length,
    saved: operations.length,
    upserted,
    modified
  };
}
