import mongoose from "mongoose";

const hotelSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      default: "Hotelbeds",
      required: true
    },

    providerCode: {
      type: String,
      required: true,
      trim: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      default: ""
    },

    countryCode: String,
    stateCode: String,
    destinationCode: String,
    zoneCode: Number,

    city: String,
    address: String,
    street: String,
    addressNumber: String,

    coordinates: {
      latitude: Number,
      longitude: Number
    },

    categoryCode: String,
    categoryGroupCode: String,
    accommodationTypeCode: String,

    segmentCodes: [Number],

    email: String,
    phones: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },

    rooms: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },

    facilities: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },

    images: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },

    giataCode: Number,
    ranking: Number,
    starCategory: String,

    supplierLastUpdate: String,

    rawContent: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    lastSyncedAt: {
      type: Date,
      default: Date.now
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

hotelSchema.index(
  { provider: 1, providerCode: 1 },
  { unique: true }
);

hotelSchema.index({
  destinationCode: 1,
  countryCode: 1
});

hotelSchema.index({
  name: "text",
  city: "text"
});

const Hotel =
  mongoose.models.Hotel ||
  mongoose.model("Hotel", hotelSchema);

export default Hotel;
