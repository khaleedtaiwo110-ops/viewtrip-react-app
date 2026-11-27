import jwt from "jsonwebtoken";

export default function requireCustomer(req, res, next) {
  const token = req.cookies?.customerToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Customer login required."
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Access denied."
      });
    }

    req.customer = decoded;
    next();

  } catch {
    return res.status(401).json({
      success: false,
      message: "Your session has expired. Please log in again."
    });
  }
}