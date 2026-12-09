import { Router } from "express";
import { getDatabaseStatus } from "../config/db.js";

const router = Router();

/**
 * GET /api/health
 * Returns API health, uptime, and sanitized database connection state.
 */
router.get("/", (_req, res) => {
  const dbStatus = getDatabaseStatus();
  res.status(200).json({
    success: true,
    data: {
      status: "ok",
      service: "ai-resume-analyzer-api",
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus.status,
      },
    },
  });
});

export default router;
