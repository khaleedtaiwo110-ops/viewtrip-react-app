
import express from "express";
import Hotel from "../models/Hotel.js";

const router = express.Router();

function parsePositiveInteger(value, fallback, maximum) {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }

  return Math.min(parsed, maximum);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ==========================================
// GET CACHED DESTINATIONS
// GET /api/hotels/destinations
// Optional: ?countryCode=NG
// ==========================================

router.get("/destinations", async (req, res) => {
  try {
    const countryCode = req.query.countryCode
      ? String(req.query.countryCode).trim().toUpperCase()
      : "";

    if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
      return res.status(400).json({
        success: false,
        message: "A valid two-letter country code is required."
      });
    }

    const match = {
      provider: "Hotelbeds",
      isActive: true,
      destinationCode: { $exists: true, $ne: "" }
    };

    if (countryCode) {
      match.countryCode = countryCode;
    }

    const destinations = await Hotel.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            destinationCode: "$destinationCode",
            countryCode: "$countryCode"
          },
          name: { $first: "$city" },
          hotelCount: { $sum: 1 }
        }
      },
      {
        $sort: {
          "_id.countryCode": 1,
          name: 1
        }
      }
    ]);

    const formattedDestinations = destinations.map((item) => ({
      destinationCode: item._id.destinationCode,
      name: item.name || item._id.destinationCode,
      countryCode: item._id.countryCode,
      hotelCount: item.hotelCount
    }));

    return res.json({
      success: true,
      provider: "MongoDB Hotelbeds cache",
      total: formattedDestinations.length,
      destinations: formattedDestinations
    });
  } catch (error) {
    console.error("Cached hotel destinations error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve cached hotel destinations."
    });
  }
});

// ==========================================
// SEARCH CACHED HOTELS
// GET /api/hotels/search
// Optional: countryCode, destinationCode, search
// ==========================================

router.get("/search", async (req, res) => {
  try {
    const destinationCode = String(req.query.destinationCode || "")
      .trim()
      .toUpperCase();

    const countryCode = req.query.countryCode
      ? String(req.query.countryCode).trim().toUpperCase()
      : "";

    const search = String(req.query.search || "").trim();

    const page = parsePositiveInteger(req.query.page, 1, 10000);
    const limit = parsePositiveInteger(req.query.limit, 20, 50);

    if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
      return res.status(400).json({
        success: false,
        message: "A valid two-letter country code is required."
      });
    }

    if (!/^[A-Z0-9_-]{1,20}$/.test(destinationCode) && destinationCode) {
      return res.status(400).json({
        success: false,
        message: "Invalid destination code."
      });
    }

    if (search.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search text is too long."
      });
    }

    const filter = {
      provider: "Hotelbeds",
      isActive: true
    };

    if (countryCode) {
      filter.countryCode = countryCode;
    }

    if (destinationCode) {
      filter.destinationCode = destinationCode;
    }

    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), "i");

      filter.$or = [
        { name: searchRegex },
        { city: searchRegex },
        { address: searchRegex }
      ];
    }

    const total = await Hotel.countDocuments(filter);

    const hotels = await Hotel.find(filter)
      .sort({ ranking: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("-rawContent")
      .lean();

    return res.json({
      success: true,
      provider: "MongoDB Hotelbeds cache",
      contentType: "cached hotel catalogue",
      hotels,
      pagination: {
        page,
        limit,
        total,
        returned: hotels.length,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Cached hotel search error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve cached hotels."
    });
  }
});

// ==========================================
// GET CACHED HOTEL DETAILS
// GET /api/hotels/:id?destinationCode=ABV&countryCode=NG
// ==========================================

router.get("/:id", async (req, res) => {
  try {
    const providerCode = String(req.params.id || "").trim();

    const destinationCode = String(req.query.destinationCode || "")
      .trim()
      .toUpperCase();

    const countryCode = String(req.query.countryCode || "NG")
      .trim()
      .toUpperCase();

    if (!/^\d+$/.test(providerCode)) {
      return res.status(400).json({
        success: false,
        message: "A valid Hotelbeds property code is required."
      });
    }

    if (!/^[A-Z]{2}$/.test(countryCode)) {
      return res.status(400).json({
        success: false,
        message: "A valid two-letter country code is required."
      });
    }

    if (!destinationCode) {
      return res.status(400).json({
        success: false,
        message: "Destination code is required."
      });
    }

    const hotel = await Hotel.findOne({
      provider: "Hotelbeds",
      providerCode,
      destinationCode,
      countryCode,
      isActive: true
    })
      .select("-rawContent")
      .lean();

    if (!hotel) {
      return res.status(404).json({
        success: false,
        message: "Hotel not found in the cached catalogue."
      });
    }

    return res.json({
      success: true,
      provider: "MongoDB Hotelbeds cache",
      hotel
    });
  } catch (error) {
    console.error("Cached hotel details error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve cached hotel details."
    });
  }
});

export default router;
