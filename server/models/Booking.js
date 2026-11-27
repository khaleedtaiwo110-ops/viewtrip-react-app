
import mongoose from "mongoose";
import { randomBytes } from "crypto";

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

    totalPrice: {
      type: String,
      default: ""
    },

    travelDate: {
      type: String,
      default: ""
    },

    checkIn: {
      type: String,
      default: ""
    },

    checkOut: {
      type: String,
      default: ""
    },

    passengers: {
      type: Number,
      default: 1
    },

    guests: {
      type: Number,
      default: 1
    },

    travelers: {
      type: Number,
      default: 1
    },

    travelClass: {
      type: String,
      default: "ECONOMY"
    },

    nationality: {
      type: String,
      default: ""
    },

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

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
