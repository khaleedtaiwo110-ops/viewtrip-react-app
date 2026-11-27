
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import requireAdmin from "../middleware/requireAdmin.js";

const router = express.Router();

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
  maxAge: 8 * 60 * 60 * 1000
};

// Admin login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    if (!process.env.ADMIN_EMAIL ||
        !process.env.ADMIN_PASSWORD_HASH ||
        !process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Admin authentication is not configured."
      });
    }

    const validEmail =
      email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase();

    const validPassword = await bcrypt.compare(
      password,
      process.env.ADMIN_PASSWORD_HASH
    );

    if (!validEmail || !validPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = jwt.sign(
      { email: process.env.ADMIN_EMAIL, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.cookie("adminToken", token, cookieOptions);

    return res.json({
      success: true,
      message: "Admin login successful."
    });

  } catch (error) {
    console.error("Admin login error:", error);
    return res.status(500).json({
      success: false,
      message: "Login failed."
    });
  }
});

// Check current admin session
router.get("/me", requireAdmin, (req, res) => {
  res.json({
    success: true,
    admin: {
      email: req.admin.email,
      role: req.admin.role
    }
  });
});

// Admin logout
router.post("/logout", (req, res) => {
  res.clearCookie("adminToken", {
    ...cookieOptions,
    maxAge: undefined
  });

  res.json({
    success: true,
    message: "Logged out successfully."
  });
});

export default router;
