const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
}

async function resolveUserFromToken(token) {
  const decoded = jwt.verify(token, getJwtSecret());
  if (!decoded?.id || !mongoose.Types.ObjectId.isValid(decoded.id)) {
    return null;
  }
  return User.findById(decoded.id).select("-passwordHash");
}

/**
 * Require a valid Bearer JWT and attach the authenticated User document
 * (without passwordHash) to req.user.
 */
async function protect(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorised: authentication token required",
        status: 401,
      });
    }

    const user = await resolveUserFromToken(token);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Not authorised: user account not found",
        status: 401,
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Not authorised: invalid or expired token",
        status: 401,
      });
    }
    next(err);
  }
}

/**
 * Optionally attach req.user when a valid Bearer token is present.
 * Allows public routes to still identify an authenticated caller (e.g. draft previews).
 */
async function optionalProtect(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) return next();

    const user = await resolveUserFromToken(token);
    if (user) req.user = user;
  } catch (_err) {
    // Public route: ignore invalid/expired optional tokens and proceed anonymously.
  }
  next();
}

/**
 * Restrict route access to users whose role is in the allowed list.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Not authorised: authentication required",
        status: 401,
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: requires role (${roles.join(" or ")})`,
        status: 403,
      });
    }

    next();
  };
}

module.exports = { protect, optionalProtect, authorize };
