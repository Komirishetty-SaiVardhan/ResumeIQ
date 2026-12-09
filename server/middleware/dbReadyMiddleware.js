import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";

/**
 * Fails database-backed requests fast with HTTP 503 instead of letting
 * Mongoose buffer queries for 10s until a timeout error occurs.
 */
export function requireDbReady(req, res, next) {
  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return next();
  }

  if (mongoose.connection.readyState !== 1) {
    return next(
      new AppError(
        "Database is currently disconnected. Please start the MongoDB service or check MONGO_URI.",
        503,
        "SERVICE_UNAVAILABLE"
      )
    );
  }

  return next();
}
