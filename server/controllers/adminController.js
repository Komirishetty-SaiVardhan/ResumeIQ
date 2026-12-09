import { z } from "zod";
import { User } from "../models/User.js";
import { Resume } from "../models/Resume.js";
import { Analysis } from "../models/Analysis.js";
import { ResumeDraft } from "../models/ResumeDraft.js";
import { getDatabaseStatus } from "../config/db.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateSchema } from "../utils/validate.js";
import {
  executeNlpPipeline,
  probeGeminiConnection,
  formatEngineDiagnostics,
} from "../services/pythonNlpService.js";

const updateUserRoleSchema = z.object({
  role: z.enum(["user", "admin"]),
});

/**
 * GET /api/admin/diagnostics
 * Admin-only runtime diagnostics: NLP pipeline health, Gemini connectivity,
 * database status, aggregate platform metrics, and sanitized user directory.
 */
export const getAdminDiagnostics = asyncHandler(async (_req, res) => {
  const [
    nlpProbe,
    geminiProbe,
    latestResume,
    totalUsers,
    totalResumes,
    totalAnalyses,
    totalDrafts,
    geminiHybridCount,
    ruleBasedCount,
    users,
  ] = await Promise.all([
    executeNlpPipeline({ mode: "probe" }),
    probeGeminiConnection(),
    Resume.findOne({})
      .sort({ createdAt: -1 })
      .select("originalFilename fileType extractionStatus extractionEngine extractedText createdAt")
      .lean(),
    User.countDocuments(),
    Resume.countDocuments(),
    Analysis.countDocuments(),
    ResumeDraft.countDocuments(),
    Analysis.countDocuments({ analysisSource: "gemini-hybrid" }),
    Analysis.countDocuments({ analysisSource: "rule-based" }),
    User.find({})
      .select("_id name email role experienceLevel targetRole createdAt")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ]);

  const engines = formatEngineDiagnostics({ nlpProbe, geminiProbe, latestResume });
  const dbStatus = getDatabaseStatus();

  res.status(200).json({
    success: true,
    data: {
      engines,
      system: {
        service: "ai-resume-analyzer-api",
        environment: env.nodeEnv,
        uptimeSeconds: Math.floor(process.uptime()),
        database: {
          status: dbStatus.status,
        },
      },
      metrics: {
        totalUsers,
        totalResumes,
        totalAnalyses,
        totalDrafts,
        geminiHybridAnalyses: geminiHybridCount,
        ruleBasedAnalyses: ruleBasedCount,
      },
      users: (users || []).map((u) => ({
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        role: u.role || "user",
        experienceLevel: u.experienceLevel || "Student / Fresher",
        targetRole: u.targetRole || "",
        createdAt: u.createdAt,
      })),
    },
  });
});

/**
 * PATCH /api/admin/users/:id/role
 * Admin-only role toggle ("user" | "admin"), preventing self-demotion.
 */
export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = validateSchema(updateUserRoleSchema, req.body);

  if (req.params.id === req.user.id && role !== "admin") {
    throw new AppError("You cannot remove your own administrator role.", 400, "VALIDATION_ERROR");
  }

  const updated = await User.findByIdAndUpdate(
    req.params.id,
    { $set: { role } },
    { new: true, runValidators: true }
  )
    .select("_id name email role experienceLevel targetRole createdAt")
    .lean();

  if (!updated) {
    throw new AppError("User account not found.", 404, "NOT_FOUND");
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: updated._id.toString(),
        name: updated.name,
        email: updated.email,
        role: updated.role || "user",
        experienceLevel: updated.experienceLevel || "Student / Fresher",
        targetRole: updated.targetRole || "",
        createdAt: updated.createdAt,
      },
    },
  });
});
