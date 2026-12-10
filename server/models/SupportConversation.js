
import mongoose from "mongoose";

const supportMessageSchema = new mongoose.Schema(
  {
    senderRole: {
      type: String,
      enum: ["customer", "admin", "system"],
      required: true
    },
    senderName: {
      type: String,
      default: ""
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },
    readAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

const supportConversationSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true
    },
    customerSnapshot: {
      name: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" }
    },
    subject: {
      type: String,
      default: "Travel support"
    },
    status: {
      type: String,
      enum: ["pending", "active", "resolved"],
      default: "pending",
      index: true
    },
    assignedTo: {
      type: String,
      default: ""
    },
    messages: {
      type: [supportMessageSchema],
      default: []
    },
    unreadForAdmin: {
      type: Number,
      default: 0
    },
    unreadForCustomer: {
      type: Number,
      default: 0
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  { timestamps: true }
);

supportConversationSchema.index({
  customerId: 1,
  status: 1,
  lastMessageAt: -1
});

const SupportConversation = mongoose.model(
  "SupportConversation",
  supportConversationSchema
);

export default SupportConversation;
