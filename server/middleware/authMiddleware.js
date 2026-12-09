import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET || env.jwtSecret;
  if (!secret || secret.length < 16) {
    throw new AppError(
      "JWT_SECRET is not properly configured on the server",
      500,
      "AUTH_CONFIG_ERROR"
    );
  }
  return secret;
}

export function signAuthToken(userId) {
  const secret = getJwtSecret();
  return jwt.sign({ sub: userId.toString() }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || env.jwtExpiresIn || "7d",
  });
}

/**
 * Protects routes by verifying the Bearer JWT and attaching the authenticated user.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required. Please log in.", 401, "UNAUTHORIZED");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError("Authentication token is missing.", 401, "UNAUTHORIZED");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, getJwtSecret());
  } catch {
    throw new AppError("Invalid or expired authentication token.", 401, "INVALID_TOKEN");
  }

  const user = await User.findById(decoded.sub).lean();
  if (!user) {
    throw new AppError("Account associated with this token no longer exists.", 401, "UNAUTHORIZED");
  }

  req.user = {
    id: user._id.toString(),
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role || "user",
    targetRole: user.targetRole || "",
    experienceLevel: user.experienceLevel || "Student / Fresher",
    preferences: user.preferences || { theme: "light" },
    createdAt: user.createdAt,
  };

  next();
});

/**
 * Enforces backend role-based authorization on protected routes.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required. Please log in.", 401, "UNAUTHORIZED"));
    }

    const userRole = req.user.role || "user";
    if (!allowedRoles.includes(userRole)) {
      return next(
        new AppError("Access denied. Administrator privileges are required.", 403, "FORBIDDEN")
      );
    }

    return next();
  };
}

export const requireAdmin = requireRole("admin");
