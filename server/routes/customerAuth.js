
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Customer from "../models/Customer.js";
import requireCustomer from "../middleware/requireCustomer.js";

const router = express.Router();

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000
};

// CUSTOMER REGISTRATION
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingCustomer = await Customer.findOne({
      email: normalizedEmail
    });

    if (existingCustomer) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const customer = await Customer.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone?.trim() || ""
    });

    const token = jwt.sign(
      {
        customerId: customer._id.toString(),
        email: customer.email,
        role: "customer"
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("customerToken", token, cookieOptions);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone
      }
    });

  } catch (error) {
    console.error("Customer registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed."
    });
  }
});

// CUSTOMER LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const customer = await Customer.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      customer.password
    );

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = jwt.sign(
      {
        customerId: customer._id.toString(),
        email: customer.email,
        role: "customer"
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("customerToken", token, cookieOptions);

    return res.json({
      success: true,
      message: "Login successful.",
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone
      }
    });

  } catch (error) {
    console.error("Customer login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed."
    });
  }
});

// CHECK CUSTOMER SESSION
router.get("/me", requireCustomer, async (req, res) => {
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

    return res.json({
      success: true,
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone
      }
    });

  } catch (error) {
    console.error("Customer session error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify customer session."
    });
  }
});

// CUSTOMER LOGOUT
router.post("/logout", (req, res) => {
  res.clearCookie("customerToken", {
    ...cookieOptions,
    maxAge: undefined
  });

  return res.json({
    success: true,
    message: "Logged out successfully."
  });
});

export default router;
