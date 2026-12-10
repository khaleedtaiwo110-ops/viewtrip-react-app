
import express from "express";
import mongoose from "mongoose";

import SupportConversation from "../models/SupportConversation.js";
import Customer from "../models/Customer.js";
import requireAdmin from "../middleware/requireAdmin.js";
import requireCustomer from "../middleware/requireCustomer.js";

const router = express.Router();

const validStatuses = ["pending", "active", "resolved"];

function validMessage(message) {
  return (
    typeof message === "string" &&
    message.trim().length > 0 &&
    message.trim().length <= 2000
  );
}

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// ==========================================
// CUSTOMER: CREATE OR REUSE SUPPORT CHAT
// POST /api/support/conversations
// ==========================================

router.post("/conversations", requireCustomer, async (req, res) => {
  try {
    const customer = await Customer.findById(
      req.customer.customerId
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer account not found."
      });
    }

    const message = validMessage(req.body.message)
      ? req.body.message.trim()
      : "I would like to speak with a ViewTrip support agent.";

    let conversation = await SupportConversation.findOne({
      customerId: customer._id,
      status: { $in: ["pending", "active"] }
    }).sort({ lastMessageAt: -1 });

    if (conversation) {
      conversation.messages.push({
        senderRole: "customer",
        senderName: customer.name,
        content: message
      });

      conversation.unreadForAdmin += 1;
      conversation.lastMessageAt = new Date();
    } else {
      conversation = new SupportConversation({
        customerId: customer._id,
        customerSnapshot: {
          name: customer.name,
          email: customer.email,
          phone: customer.phone || ""
        },
        subject: "Travel support request",
        status: "pending",
        unreadForAdmin: 1,
        messages: [
          {
            senderRole: "customer",
            senderName: customer.name,
            content: message
          }
        ],
        lastMessageAt: new Date()
      });
    }

    await conversation.save();

    return res.status(200).json({
      success: true,
      message: "Your support conversation is ready.",
      conversation
    });
  } catch (error) {
    console.error("Create support conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to start support chat."
    });
  }
});

// ==========================================
// CUSTOMER: LIST OWN CONVERSATIONS
// GET /api/support/conversations
// ==========================================

router.get("/conversations", requireCustomer, async (req, res) => {
  try {
    const conversations = await SupportConversation.find({
      customerId: req.customer.customerId
    })
      .sort({ lastMessageAt: -1 })
      .select("-messages");

    return res.json({
      success: true,
      conversations
    });
  } catch (error) {
    console.error("Customer support list error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your support conversations."
    });
  }
});

// ==========================================
// CUSTOMER: READ OWN CONVERSATION
// GET /api/support/conversations/:id
// ==========================================

router.get("/conversations/:id", requireCustomer, async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID."
      });
    }

    const conversation = await SupportConversation.findOne({
      _id: req.params.id,
      customerId: req.customer.customerId
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Support conversation not found."
      });
    }

    conversation.unreadForCustomer = 0;
    conversation.messages.forEach((message) => {
      if (message.senderRole === "admin" && !message.readAt) {
        message.readAt = new Date();
      }
    });

    await conversation.save();

    return res.json({
      success: true,
      conversation
    });
  } catch (error) {
    console.error("Customer support detail error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load this conversation."
    });
  }
});

// ==========================================
// CUSTOMER: SEND MESSAGE
// POST /api/support/conversations/:id/messages
// ==========================================

router.post(
  "/conversations/:id/messages",
  requireCustomer,
  async (req, res) => {
    try {
      if (!validId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID."
        });
      }

      if (!validMessage(req.body.message)) {
        return res.status(400).json({
          success: false,
          message: "Enter a message of up to 2,000 characters."
        });
      }

      const customer = await Customer.findById(
        req.customer.customerId
      );

      const conversation = await SupportConversation.findOne({
        _id: req.params.id,
        customerId: req.customer.customerId
      });

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Support conversation not found."
        });
      }

      if (conversation.status === "resolved") {
        return res.status(409).json({
          success: false,
          message: "This conversation is resolved. Start a new support request."
        });
      }

      conversation.messages.push({
        senderRole: "customer",
        senderName: customer?.name || "Customer",
        content: req.body.message.trim()
      });

      conversation.unreadForAdmin += 1;
      conversation.lastMessageAt = new Date();

      await conversation.save();

      return res.json({
        success: true,
        conversation
      });
    } catch (error) {
      console.error("Customer support message error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to send your message."
      });
    }
  }
);

// ==========================================
// ADMIN: LIST ALL CONVERSATIONS
// GET /api/support/admin/conversations
// ==========================================

router.get(
  "/admin/conversations",
  requireAdmin,
  async (req, res) => {
    try {
      const { status = "all" } = req.query;

      const filter = {};

      if (status !== "all") {
        if (!validStatuses.includes(status)) {
          return res.status(400).json({
            success: false,
            message: "Invalid support status."
          });
        }

        filter.status = status;
      }

      const conversations = await SupportConversation.find(filter)
        .populate("customerId", "name email phone")
        .sort({ lastMessageAt: -1 })
        .limit(100);

      const counts = await SupportConversation.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ]);

      return res.json({
        success: true,
        conversations,
        counts: counts.reduce((result, item) => {
          result[item._id] = item.count;
          return result;
        }, {
          pending: 0,
          active: 0,
          resolved: 0
        })
      });
    } catch (error) {
      console.error("Admin support list error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load support conversations."
      });
    }
  }
);

// ==========================================
// ADMIN: READ CONVERSATION
// GET /api/support/admin/conversations/:id
// ==========================================

router.get(
  "/admin/conversations/:id",
  requireAdmin,
  async (req, res) => {
    try {
      if (!validId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID."
        });
      }

      const conversation = await SupportConversation.findById(
        req.params.id
      ).populate("customerId", "name email phone");

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }

      conversation.unreadForAdmin = 0;
      conversation.messages.forEach((message) => {
        if (message.senderRole === "customer" && !message.readAt) {
          message.readAt = new Date();
        }
      });

      await conversation.save();

      return res.json({
        success: true,
        conversation
      });
    } catch (error) {
      console.error("Admin support detail error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load conversation."
      });
    }
  }
);

// ==========================================
// ADMIN: REPLY TO CUSTOMER
// POST /api/support/admin/conversations/:id/messages
// ==========================================

router.post(
  "/admin/conversations/:id/messages",
  requireAdmin,
  async (req, res) => {
    try {
      if (!validId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID."
        });
      }

      if (!validMessage(req.body.message)) {
        return res.status(400).json({
          success: false,
          message: "Enter a message of up to 2,000 characters."
        });
      }

      const conversation = await SupportConversation.findById(
        req.params.id
      );

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }

      if (conversation.status === "resolved") {
        return res.status(409).json({
          success: false,
          message: "Reopen this conversation before replying."
        });
      }

      conversation.messages.push({
        senderRole: "admin",
        senderName: req.admin.email || "ViewTrip Support",
        content: req.body.message.trim()
      });

      conversation.status = "active";
      conversation.assignedTo = req.admin.email || "";
      conversation.unreadForCustomer += 1;
      conversation.lastMessageAt = new Date();

      await conversation.save();

      return res.json({
        success: true,
        conversation
      });
    } catch (error) {
      console.error("Admin support reply error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to send your reply."
      });
    }
  }
);

// ==========================================
// ADMIN: UPDATE CONVERSATION STATUS
// PATCH /api/support/admin/conversations/:id/status
// ==========================================

router.patch(
  "/admin/conversations/:id/status",
  requireAdmin,
  async (req, res) => {
    try {
      if (!validId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID."
        });
      }

      const { status } = req.body;

      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid support status."
        });
      }

      const conversation = await SupportConversation.findById(
        req.params.id
      );

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }

      conversation.status = status;
      conversation.assignedTo =
        status === "active" ? req.admin.email || "" : conversation.assignedTo;

      await conversation.save();

      return res.json({
        success: true,
        conversation
      });
    } catch (error) {
      console.error("Support status update error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update conversation status."
      });
    }
  }
);

export default router;
