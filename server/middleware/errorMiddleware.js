import { AppError } from "../utils/AppError.js";
import { logger } from "../utils/logger.js";
import { env, redactSensitiveText } from "../config/env.js";

/**
 * Handles unmatched routes with a consistent 404 JSON response.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, "NOT_FOUND"));
}

/**
 * Centralized Express error-handling middleware.
 * Normalizes Mongoose, validation, and operational errors into a single JSON structure.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || "INTERNAL_ERROR";
  let message = err.message || "Something went wrong";
  let details = err.details || null;

  // Mongoose invalid ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    code = "INVALID_ID";
    message = `Invalid identifier format for ${err.path}`;
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // MongoDB duplicate key error (e.g. duplicate email)
  if (err.code === 11000) {
    statusCode = 409;
    code = "DUPLICATE_RESOURCE";
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    message = `${field} already exists`;
  }

  if (statusCode >= 500) {
    logger.error("Unhandled server error", {
      code,
      message: redactSensitiveText(err.message),
    });
  }

  const isSafeOperational = Boolean(err.isOperational);
  const clientMessage =
    statusCode >= 500 && (!isSafeOperational || env.nodeEnv === "production")
      ? isSafeOperational
        ? redactSensitiveText(message)
        : "Internal server error"
      : redactSensitiveText(message);

  const response = {
    success: false,
    error: {
      code,
      message: clientMessage,
      ...(details ? { details } : {}),
    },
  };

  res.status(statusCode).json(response);
}
