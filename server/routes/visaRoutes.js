import express from "express";
import VisaCountry from "../models/VisaCountry.js";
import requireAdmin from "../middleware/requireAdmin.js";

const router = express.Router();

// Get published visa information
router.get("/", async (req, res) => {
  try {
    const { nationality = "Nigeria" } = req.query;

    const visas = await VisaCountry.find({
      nationality,
      isPublished: true,
    }).sort({ country: 1 });

    res.json({
      success: true,
      visas,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve visa information.",
    });
  }
});

// Admin: Get all visa records
router.get("/admin/all", requireAdmin, async (req, res) => {
  try {
    const visas = await VisaCountry.find().sort({ country: 1 });

    res.json({ success: true, visas });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve visa records.",
    });
  }
});

// Admin: Add a visa record
router.post("/", requireAdmin, async (req, res) => {
  try {
    const visa = await VisaCountry.create(req.body);

    res.status(201).json({
      success: true,
      visa,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.code === 11000
        ? "A record already exists for this country and nationality."
        : error.message,
    });
  }
});

// Admin: Update a visa record
router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const visa = await VisaCountry.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!visa) {
      return res.status(404).json({
        success: false,
        message: "Visa record not found.",
      });
    }

    res.json({ success: true, visa });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Admin: Delete a visa record
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const visa = await VisaCountry.findByIdAndDelete(req.params.id);

    if (!visa) {
      return res.status(404).json({
        success: false,
        message: "Visa record not found.",
      });
    }

    res.json({
      success: true,
      message: "Visa record deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete visa record.",
    });
  }
});

export default router;