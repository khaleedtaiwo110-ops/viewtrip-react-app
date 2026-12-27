
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";

import adminAuthRoutes from "./server/routes/adminAuth.js";
import aiRoutes from "./server/routes/aiRoutes.js";
import destinationRoutes from "./tour/routes/destinations.js";
import flightTrackingRouter from "./routes/flightTracking.js";
import visaRoutes from "./server/routes/visaRoutes.js";
import customerAuthRoutes from "./server/routes/customerAuth.js";
import flightRoutes from "./server/routes/flightRoutes.js";
import { testHotelbedsConnection } from "./server/integrations/hotelbeds/hotelbedsTest.js";
import hotelbedsRoutes from "./server/routes/hotelbedsRoutes.js";
import hotelRoutes from "./server/routes/hotelRoutes.js";
import supportRoutes from "./server/routes/supportRoutes.js";

import {
  sendBookingEmails,
  sendBookingStatusEmail,
  verifyMailer
} from "./server/utils/mailer.js";

import Booking from "./server/models/Booking.js";
import Customer from "./server/models/Customer.js";
import requireAdmin from "./server/middleware/requireAdmin.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// MIDDLEWARE
// ==========================================

const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/destinations", destinationRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/flight-tracking", flightTrackingRouter);
app.use("/api/admin", adminAuthRoutes);
app.use("/api/visas", visaRoutes);
app.use("/api/customer", customerAuthRoutes);
app.use("/api/hotelbeds", hotelbedsRoutes);
app.use("/api/hotels", hotelRoutes);
app.use("/api/support", supportRoutes);

// Travelport flight search and pricing routes.
// Existing endpoints remain:
// GET  /api/flight-offers
// POST /api/price-offer
app.use("/api", flightRoutes);

// ==========================================
// BOOKING SUBMISSION
// POST /api/send-booking
// ==========================================


app.post("/api/send-booking", async (req, res) => {
  const data = req.body || {};

  // ==========================================
  // VALIDATION
  // ==========================================

  if (
    !data.name?.trim() ||
    !data.email?.trim() ||
    !data.itemName?.trim() ||
    !data.type
  ) {
    return res.status(400).json({
      success: false,
      message: "Name, email, booking type and item name are required."
    });
  }

  const validTypes = ["flight", "hotel", "tour", "visa"];

  if (!validTypes.includes(data.type)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking type."
    });
  }

  const getPositiveNumber = (value, fallback = 1) => {
    const number = Number(value);

    return Number.isInteger(number) && number >= 1
      ? number
      : fallback;
  };

  try {
    // ==========================================
    // IDENTIFY LOGGED-IN CUSTOMER
    // ==========================================

    let customerId = null;

    const token = req.cookies?.customerToken;

    if (token) {
      try {
        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET
        );

        if (decoded.role === "customer") {
          const customer = await Customer.findById(
            decoded.customerId
          );

          if (customer) {
            customerId = customer._id;
          }
        }
      } catch (authError) {
        console.log(
          "No valid customer session. Saving as guest booking."
        );
      }
    }

    // ==========================================
    // NORMALIZE OPTIONAL ADD-ONS
    // ==========================================

    const selectedAddons = Array.isArray(data.selectedAddons)
      ? data.selectedAddons
          .filter(
            (addon) =>
              addon &&
              typeof addon.id === "string" &&
              typeof addon.name === "string"
          )
          .map((addon) => ({
            id: addon.id,
            name: addon.name
          }))
      : [];

    // ==========================================
    // PREPARE BOOKING DATA
    // ==========================================

    const bookingData = {
      customerId,

      // Customer information
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      phone: data.phone || "",

      // Booking identification
      type: data.type,
      itemName: data.itemName.trim(),

      // Price
      totalPrice: data.totalPrice ?? "",
      currency: data.currency || "NGN",

      // General travel information
      travelDate: data.travelDate || "",
      returnDate: data.returnDate || "",
      tripType: data.tripType || "",
      legs: Array.isArray(data.legs)
        ? data.legs
          .filter(
             (leg) =>
              leg &&
              typeof leg.origin === "string" &&
              typeof leg.destination === "string" &&
              typeof leg.date === "string"
          )
          .map((leg) => ({
            origin: leg.origin.trim().toUpperCase(),
            destination: leg.destination.trim().toUpperCase(),
            date: leg.date
          }))
        : [],

      // Flight information
      passengers: getPositiveNumber(data.passengers),
      travelClass: data.travelClass || "ECONOMY",
      flightDetails: data.flightDetails || null,
      selectedAddons,

      // Hotel information
      checkIn: data.checkIn || "",
      checkOut: data.checkOut || "",
      guests: getPositiveNumber(data.guests),
      rooms: getPositiveNumber(data.rooms),

      // Tour information
      travelers: getPositiveNumber(data.travelers),
      tourId: data.tourId || null,

      // Visa information
      country: data.country || "",
      nationality: data.nationality || "",
      visaType: data.visaType || "",
      applicants: getPositiveNumber(data.applicants),

      // Additional information
      specialRequests: data.specialRequests || "",

      // Booking status
      status: "Pending"
    };

    // ==========================================
    // SAVE TO MONGODB
    // ==========================================

    const newBooking = await Booking.create(bookingData);

    console.log(
      "Booking saved:",
      newBooking.bookingReference
    );

    // ==========================================
    // SEND BOOKING EMAILS
    // ==========================================

    let emailSent = true;

    try {
      await sendBookingEmails({
        ...bookingData,
        bookingReference: newBooking.bookingReference
      });
    } catch (emailError) {
      emailSent = false;

      console.error(
        "Booking saved, but email delivery failed:",
        emailError
      );
    }

    // ==========================================
    // RESPONSE
    // ==========================================

    return res.status(201).json({
      success: true,
      message: emailSent
        ? "Booking saved and confirmation emails sent."
        : "Booking saved, but email notification could not be delivered.",

      bookingReference: newBooking.bookingReference,
      emailSent
    });

  } catch (error) {
    console.error(
      "Booking submission error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to save your booking. Please try again."
    });
  }
});
// ==========================================
// CUSTOMER BOOKINGS
// GET /api/customer/bookings
// ==========================================

app.get("/api/customer/bookings", async (req, res) => {
  const token = req.cookies?.customerToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Please log in to view your bookings."
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "customer" || !decoded.customerId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized."
      });
    }

    const bookings = await Booking.find({
      customerId: decoded.customerId
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      bookings
    });

  } catch (error) {
    console.error("Customer bookings error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Session expired. Please log in again."
    });
  }
});

// ==========================================
// ADMIN BOOKINGS
// GET /api/admin/bookings
// ==========================================

app.get("/api/admin/bookings", requireAdmin, async (req, res) => {
  try {
    const bookings = await Booking.find({})
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      bookings
    });

  } catch (error) {
    console.error("Admin bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve bookings."
    });
  }
});

// ==========================================
// ADMIN CUSTOMERS
// GET /api/admin/customers
// ==========================================

app.get("/api/admin/customers", requireAdmin, async (req, res) => {
  try {
    const [registeredCustomers, allBookings] = await Promise.all([
      Customer.find({})
        .select("name email phone createdAt")
        .sort({ createdAt: -1 })
        .lean(),

      Booking.find({})
        .sort({ createdAt: -1 })
        .lean()
    ]);

    const customerMap = new Map();

    // Add registered customers first.
    registeredCustomers.forEach((customer) => {
      const email = customer.email?.trim().toLowerCase();

      if (!email) return;

      customerMap.set(email, {
        _id: customer._id,
        name: customer.name,
        email,
        phone: customer.phone || "",
        createdAt: customer.createdAt,
        isRegistered: true,
        bookingCount: 0,
        totalBookingValue: 0,
        bookings: []
      });
    });

    // Add guest bookings and attach bookings to existing customers.
    allBookings.forEach((booking) => {
      const email = booking.email?.trim().toLowerCase();

      if (!email) return;

      if (!customerMap.has(email)) {
        customerMap.set(email, {
          _id: `guest-${email}`,
          name: booking.name || "Guest Customer",
          email,
          phone: booking.phone || "",
          createdAt: booking.createdAt,
          isRegistered: false,
          bookingCount: 0,
          totalBookingValue: 0,
          bookings: []
        });
      }

      const customer = customerMap.get(email);

      customer.bookingCount += 1;
      customer.bookings.push(booking);

      // Only count clearly numeric booking values.
      const rawPrice = String(booking.totalPrice || "")
        .replace(/^(NGN|₦|N)\s*/i, "")
        .replace(/,/g, "")
        .trim();

      if (/^\d+(\.\d{1,2})?$/.test(rawPrice)) {
        customer.totalBookingValue += Number(rawPrice);
      }

      // Use booking details if registered profile lacks a phone number.
      if (!customer.phone && booking.phone) {
        customer.phone = booking.phone;
      }
    });

    const customers = Array.from(customerMap.values())
      .sort((a, b) => {
        return (
          new Date(b.createdAt || 0) -
          new Date(a.createdAt || 0)
        );
      });

    return res.status(200).json({
      success: true,
      customers
    });

  } catch (error) {
    console.error("Admin customers error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve customers."
    });
  }
});

// ==========================================
// UPDATE BOOKING STATUS
// PATCH /api/admin/bookings/:id/status
// ==========================================

app.patch(
  "/api/admin/bookings/:id/status",
  requireAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const allowedStatuses = [
        "Pending",
        "Processing",
        "Confirmed",
        "Cancelled"
      ];

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking ID."
        });
      }

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status."
        });
      }

      const booking = await Booking.findById(id);

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found."
        });
      }

      const previousStatus = booking.status;

      if (previousStatus === status) {
        return res.status(200).json({
          success: true,
          message: "Booking already has this status.",
          booking,
          emailSent: false
        });
      }

      booking.status = status;
      await booking.save();

      let emailSent = false;

      try {
        await sendBookingStatusEmail(booking, previousStatus);
        emailSent = true;
      } catch (emailError) {
        console.error(
          "Booking status email failed:",
          emailError.message
        );
      }

      return res.status(200).json({
        success: true,
        message: emailSent
          ? "Booking updated and customer notified."
          : "Booking updated, but customer notification email could not be sent.",
        booking,
        emailSent
      });

    } catch (error) {
      console.error("Booking status update error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update booking status."
      });
    }
  }
);

app.get("/api/hotelbeds/test", async (req, res) => {
  const result = await testHotelbedsConnection();

  res.status(result.success ? 200 : 502).json(result);
});

// ==========================================
// CONNECT DATABASE AND START SERVER
// ==========================================

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB Atlas successfully!");

    app.listen(PORT, async () => {
      console.log(`Server running on port ${PORT}`);

      await verifyMailer();
    });
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error);
  });
