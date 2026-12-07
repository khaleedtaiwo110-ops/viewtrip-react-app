
import express from "express";
import { searchHotelbedsAvailability } from "../integrations/hotelbeds/hotelbedsAvailability.js";
import { getHotelbedsHotels } from "../integrations/hotelbeds/hotelbedsContent.js";
import { getHotelbedsDestinations } from "../integrations/hotelbeds/hotelbedsContent.js";
import { syncHotelbedsDestination } from "../integrations/hotelbeds/hotelbedsSync.js";

const router = express.Router();

router.get("/search", async (req, res) => {
  try {
    const {
      hotelCodes,
      checkIn,
      checkOut,
      adults = "2",
      rooms = "1"
    } = req.query;

    if (!hotelCodes || !checkIn || !checkOut) {
      return res.status(400).json({
        success: false,
        message: "hotelCodes, checkIn and checkOut are required."
      });
    }

    const codes = String(hotelCodes)
      .split(",")
      .map(code => Number(code.trim()));

    if (
      codes.length === 0 ||
      codes.length > 100 ||
      codes.some(code => !Number.isInteger(code) || code <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide between 1 and 100 valid numeric hotel codes."
      });
    }

    const validDate = value =>
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
      new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

    if (
      !validDate(checkIn) ||
      !validDate(checkOut) ||
      checkOut <= checkIn
    ) {
      return res.status(400).json({
        success: false,
        message: "Check-in and check-out must be valid dates, with check-out after check-in."
      });
    }

    const adultCount = Number(adults);
    const roomCount = Number(rooms);

    if (
      !Number.isInteger(adultCount) ||
      adultCount < 1 ||
      adultCount > 9 ||
      !Number.isInteger(roomCount) ||
      roomCount < 1 ||
      roomCount > 9
    ) {
      return res.status(400).json({
        success: false,
        message: "Adults and rooms must be whole numbers between 1 and 9."
      });
    }

    const data = await searchHotelbedsAvailability({
      hotelCodes: codes,
      checkIn,
      checkOut,
      adults: adultCount,
      rooms: roomCount
    });

    return res.json({
      success: true,
      provider: "Hotelbeds",
      results: data
    });

  } catch (error) {
    console.error(
      "Hotelbeds availability error:",
      error.response?.data || error.message
    );

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Hotelbeds availability search failed.",
      error: error.response?.data || error.message
    });
  }
});


router.get("/content/hotels", async (req, res) => {
  // Temporary development-only endpoint.
  if (process.env.NODE_ENV === "production") {
    return res.status(404).json({ success: false });
  }

  try {
    const {
      from = "1",
      to = "1000",
      language = "ENG",
      destinationCode,
      countryCode = "NG"
    } = req.query;

    const data = await getHotelbedsHotels({
      from,
      to,
      language,
      destinationCode,
      countryCode
    });

    return res.json({
      success: true,
      provider: "Hotelbeds",
      contentType: "hotel catalogue",
      results: data
    });
  } catch (error) {
    console.error(
      "Hotelbeds content error:",
      error.response?.data || error.message
    );

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Hotelbeds content request failed.",
      error: error.response?.data || error.message
    });
  }
});


router.get("/content/destinations", async (req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(404).json({ success: false });
  }

  try {
    const countryCodes = String(req.query.countryCodes || "NG")
      .toUpperCase();

    const data = await getHotelbedsDestinations({ countryCodes });

    return res.json({
      success: true,
      provider: "Hotelbeds",
      results: data
    });
  } catch (error) {
    console.error(
      "Hotelbeds destinations error:",
      error.response?.data || error.message
    );

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Could not retrieve Hotelbeds destinations.",
      error: error.response?.data || error.message
    });
  }
});


// ==========================================
// SYNC HOTELBEDS CONTENT INTO MONGODB
// POST /api/hotelbeds/content/sync
// DEVELOPMENT ONLY
// ==========================================

router.post("/content/sync", async (req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(404).json({
      success: false,
      message: "Not available."
    });
  }

  try {
    const {
      destinationCode,
      countryCode = "NG",
      maxHotels = 10
    } = req.body;

    if (
      !destinationCode ||
      !/^[A-Z0-9]{2,5}$/i.test(String(destinationCode))
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid destinationCode is required."
      });
    }

    if (
      !/^[A-Z]{2}$/i.test(String(countryCode)) ||
      !Number.isInteger(Number(maxHotels)) ||
      Number(maxHotels) < 1 ||
      Number(maxHotels) > 10
    ) {
      return res.status(400).json({
        success: false,
        message: "countryCode must be a two-letter code and maxHotels must be between 1 and 10."
      });
    }

    const result = await syncHotelbedsDestination({
      destinationCode,
      countryCode,
      maxHotels: Number(maxHotels)
    });

    return res.json({
      success: true,
      message: "Hotel catalogue sync completed.",
      result
    });

  } catch (error) {
    console.error(
      "Hotelbeds catalogue sync error:",
      error.response?.data || error.message
    );

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Hotel catalogue sync failed.",
      error: error.response?.data || error.message
    });
  }
});

export default router;
