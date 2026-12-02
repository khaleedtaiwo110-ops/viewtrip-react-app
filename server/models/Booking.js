
import mongoose from "mongoose";
import { randomBytes } from "crypto";

// ==========================================
// SELECTED BOOKING EXTRAS
// ==========================================

const selectedAddonSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      default: ""
    },
    name: {
      type: String,
      required: true,
      trim: true
    }
  },
  {
    _id: false
  }
);

// ==========================================
// BOOKING SCHEMA
// ==========================================

const bookingSchema = new mongoose.Schema(
  {
    bookingReference: {
      type: String,
      unique: true,
      required: true,
      default: () =>
        `VTR-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`
    },

    // Customer account association (null for guest bookings)
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null
    },

    // Customer information
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    phone: {
      type: String,
      default: ""
    },

    // Booking category
    type: {
      type: String,
      enum: ["flight", "hotel", "tour", "visa"],
      required: true
    },

    itemName: {
      type: String,
      required: true,
      trim: true
    },

    // ==========================================
    // PRICE INFORMATION
    // ==========================================

    totalPrice: {
      type: String,
      default: ""
    },

    currency: {
      type: String,
      default: "NGN",
      uppercase: true,
      trim: true
    },

    // ==========================================
    // FLIGHT BOOKING INFORMATION
    // ==========================================

    travelDate: {
      type: String,
      default: ""
    },

    returnDate: {
      type: String,
      default: ""
    },

    tripType: {
      type: String,
      default: "oneway"
    },

    passengers: {
      type: Number,
      min: 1,
      default: 1
    },

    travelClass: {
      type: String,
      default: "ECONOMY"
    },

    // Flexible because Travelport offer structures can vary.
    flightDetails: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    selectedAddons: {
      type: [selectedAddonSchema],
      default: []
    },

    // ==========================================
    // HOTEL BOOKING INFORMATION
    // ==========================================

    checkIn: {
      type: String,
      default: ""
    },

    checkOut: {
      type: String,
      default: ""
    },

    guests: {
      type: Number,
      min: 1,
      default: 1
    },

    rooms: {
      type: Number,
      min: 1,
      default: 1
    },

    // ==========================================
    // TOUR BOOKING INFORMATION
    // ==========================================

    travelers: {
      type: Number,
      min: 1,
      default: 1
    },

    tourId: {
      type: String,
      default: ""
    },

    // ==========================================
    // VISA BOOKING INFORMATION
    // ==========================================

    country: {
      type: String,
      default: ""
    },

    nationality: {
      type: String,
      default: ""
    },

    visaType: {
      type: String,
      default: ""
    },

    applicants: {
      type: Number,
      min: 1,
      default: 1
    },

    // ==========================================
    // ADDITIONAL INFORMATION
    // ==========================================

    specialRequests: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: ["Pending", "Processing", "Confirmed", "Cancelled"],
      default: "Pending"
    }
  },
  {
    timestamps: true
  }
);

// ==========================================
// MODEL
// ==========================================

const Booking =
  mongoose.models.Booking ||
  mongoose.model("Booking", bookingSchema);

export default Booking;
