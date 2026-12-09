import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { apiLimiter } from "./middleware/rateLimiter.js";
import { requireDbReady } from "./middleware/dbReadyMiddleware.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import analysisRoutes from "./routes/analysisRoutes.js";
import builderRoutes from "./routes/builderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

const app = express();

// Trust reverse proxy headers (Render / Railway / Nginx) for accurate rate limiting
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// CORS configured for single or comma-separated frontend origins
const allowedOrigins = (env.clientUrl || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Parse JSON and URL-encoded bodies safely
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Apply rate limiting to all /api endpoints
app.use("/api", apiLimiter);

// API Routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", requireDbReady, authRoutes);
app.use("/api/resumes", requireDbReady, resumeRoutes);
app.use("/api/analyses", requireDbReady, analysisRoutes);
app.use("/api/builder", requireDbReady, builderRoutes);
app.use("/api/admin", requireDbReady, adminRoutes);

// 404 & Centralized Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
