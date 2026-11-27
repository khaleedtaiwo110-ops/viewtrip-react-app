import express from "express";
import multer from "multer";
import { createRequire } from "node:module";
import { v2 as cloudinary } from "cloudinary";
import Destination from "../models/Destination.js";
import requireAdmin from "../../server/middleware/requireAdmin.js";

const require = createRequire(import.meta.url);
const CloudinaryStorage = require("multer-storage-cloudinary");
const router = express.Router();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "travel_community",
    allowed_formats: ["jpg", "png", "jpeg", "webp"],
  },
});

const upload = multer({ storage });

// Get all tour packages for admin dashboard
router.get("/admin/all", requireAdmin, async (req, res) => {
  try {
    const destinations = await Destination.find()
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      destinations,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});


// GET one destination by ID
router.get("/:id", async (req, res) => {
  try {
    const destination = await Destination.findById(req.params.id);

    if (!destination) {
      return res.status(404).json({
        success: false,
        message: "Tour package not found."
      });
    }

    res.json({
      success: true,
      destination
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
});
// 1. GET all destinations
router.get("/", async (req, res) => {
  try {
    const destinations = await Destination.find().sort({ createdAt: -1 });
    res.json(destinations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. POST new destination (Admin Upload)
router.post("/", requireAdmin, upload.single("image"), async (req, res) => {
  try {
    const { title, location, duration, price, description } = req.body;
    const newDestination = new Destination({
      title,
      location,
      duration,
      price,
      description,
      image: req.file.path,
    });

    await newDestination.save();
    res.status(201).json(newDestination);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. POST a review & star rating
router.post("/:id/reviews", async (req, res) => {
  try {
    const { userName, rating, comment } = req.body;
    const destination = await Destination.findById(req.params.id);
    if (!destination) return res.status(404).json({ error: "Not found" });

    destination.reviews.push({ userName, rating: Number(rating), comment });
    await destination.save();
    res.status(201).json(destination);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. POST a community thought
router.post("/:id/discussions", async (req, res) => {
  try {
    const { userName, message } = req.body;
    const destination = await Destination.findById(req.params.id);
    if (!destination) return res.status(404).json({ error: "Not found" });

    destination.discussions.push({ userName, message });
    await destination.save();
    res.status(201).json(destination);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update an existing tour package (Admin only)
router.put("/:id", requireAdmin, upload.single("image"), async (req, res) => {
  try {
    const { title, location, duration, price, description } = req.body;

    const updates = {
      title,
      location,
      duration,
      price,
      description,
    };

    // Only replace the image if a new one was uploaded
    if (req.file) {
      updates.image = req.file.path;
    }

    const updatedDestination = await Destination.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!updatedDestination) {
      return res.status(404).json({
        success: false,
        message: "Tour package not found.",
      });
    }

    res.json({
      success: true,
      destination: updatedDestination,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// Delete a tour package (Admin only)
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const deletedDestination = await Destination.findByIdAndDelete(
      req.params.id
    );

    if (!deletedDestination) {
      return res.status(404).json({
        success: false,
        message: "Tour package not found.",
      });
    }

    res.json({
      success: true,
      message: "Tour package deleted successfully.",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

export default router;