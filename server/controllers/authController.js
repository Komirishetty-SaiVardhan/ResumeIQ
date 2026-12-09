import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateSchema } from "../utils/validate.js";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/authValidator.js";
import { signAuthToken } from "../middleware/authMiddleware.js";
import { logger } from "../utils/logger.js";

function sanitizeUser(user) {
  return {
    id: user._id ? user._id.toString() : user.id,
    name: user.name,
    email: user.email,
    role: user.role || "user",
    targetRole: user.targetRole || "",
    experienceLevel: user.experienceLevel || "Student / Fresher",
    preferences: {
      theme: user.preferences?.theme || "light",
    },
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = validateSchema(registerSchema, req.body);

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError("An account with this email already exists.", 409, "DUPLICATE_RESOURCE");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: "user",
  });

  const token = signAuthToken(user._id);
  logger.info("User registered", { userId: user._id.toString() });

  res.status(201).json({
    success: true,
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

/**
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = validateSchema(loginSchema, req.body);

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !user.passwordHash) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  const token = signAuthToken(user._id);
  logger.info("User logged in", { userId: user._id.toString() });

  res.status(200).json({
    success: true,
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

/**
 * GET /api/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: sanitizeUser(req.user),
    },
  });
});

/**
 * PATCH /api/auth/profile
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const updates = validateSchema(updateProfileSchema, req.body);

  const setFields = {};
  if (updates.name !== undefined) setFields.name = updates.name;
  if (updates.targetRole !== undefined) setFields.targetRole = updates.targetRole;
  if (updates.experienceLevel !== undefined) setFields.experienceLevel = updates.experienceLevel;
  if (updates.preferences?.theme !== undefined) {
    setFields["preferences.theme"] = updates.preferences.theme;
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: setFields },
    { new: true, runValidators: true }
  );

  if (!updatedUser) {
    throw new AppError("User account not found.", 404, "NOT_FOUND");
  }

  res.status(200).json({
    success: true,
    data: {
      user: sanitizeUser(updatedUser),
    },
  });
});

/**
 * PATCH /api/auth/password
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = validateSchema(changePasswordSchema, req.body);

  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!user || !user.passwordHash) {
    throw new AppError("User account not found.", 404, "NOT_FOUND");
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError("Current password is incorrect.", 401, "INVALID_CREDENTIALS");
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  logger.info("User updated password", { userId: user._id.toString() });

  res.status(200).json({
    success: true,
    data: {
      message: "Password updated successfully.",
    },
  });
});
