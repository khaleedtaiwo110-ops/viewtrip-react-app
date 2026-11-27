import mongoose from "mongoose";

const visaCountrySchema = new mongoose.Schema(
  {
    country: {
      type: String,
      required: true,
      trim: true,
    },

    nationality: {
      type: String,
      required: true,
      trim: true,
      default: "Nigeria",
    },

    visaStatus: {
      type: String,
      required: true,
      enum: ["Visa Free", "Visa on Arrival", "eVisa", "Visa Required"],
    },

    visaType: {
      type: String,
      trim: true,
      default: "",
    },

    permittedStay: {
      type: String,
      trim: true,
      default: "",
    },

    visaFee: {
      type: String,
      trim: true,
      default: "",
    },

    processingTime: {
      type: String,
      trim: true,
      default: "",
    },

    requirements: {
      type: [String],
      default: [],
    },

    notes: {
      type: String,
      default: "",
    },

    sourceUrl: {
      type: String,
      default: "",
    },

    lastVerifiedAt: {
      type: Date,
      default: null,
    },

    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

visaCountrySchema.index(
  { country: 1, nationality: 1 },
  { unique: true }
);

const VisaCountry = mongoose.model("VisaCountry", visaCountrySchema);

export default VisaCountry;