import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import { User } from "../models/User.js";
import { Resume } from "../models/Resume.js";
import { Analysis } from "../models/Analysis.js";
import { RESUME_SCORING_RUBRIC, JOB_MATCH_WEIGHTS } from "../config/scoringConfig.js";
import { requireDbReady } from "../middleware/dbReadyMiddleware.js";
import { requireAdmin } from "../middleware/authMiddleware.js";
import {
  extractGeminiResponseText,
  parseGeminiJson,
  redactSensitiveText,
} from "../config/env.js";

describe("Phase 1: Backend Health, Error Handling & Database Models", () => {
  it("GET /api/health returns 200 with service metadata and security headers without leaking DB names", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(res.body.data.service).toBe("ai-resume-analyzer-api");
    expect(res.body.data.database).toHaveProperty("status");
    expect(res.body.data.database).not.toHaveProperty("name");
    expect(res.body.data).not.toHaveProperty("environment");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("returns 404 JSON structure for unknown routes", async () => {
    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("validates scoring rubric sums to 100 and JD weights sum to 1.0", () => {
    const totalPoints = Object.values(RESUME_SCORING_RUBRIC).reduce(
      (sum, item) => sum + item.maxPoints,
      0
    );
    expect(totalPoints).toBe(100);

    const totalWeight = Object.values(JOB_MATCH_WEIGHTS).reduce((sum, w) => sum + w, 0);
    expect(totalWeight).toBeCloseTo(1.0, 5);
  });

  it("validates User schema rules", () => {
    const validUser = new User({
      name: "Sai Vardhan",
      email: "sai@example.com",
      passwordHash: "$2a$10$hashedpasswordexamplevalue",
    });
    expect(validUser.validateSync()).toBeUndefined();

    const invalidUser = new User({
      name: "A",
      email: "not-an-email",
    });
    const error = invalidUser.validateSync();
    expect(error).toBeDefined();
    expect(error.errors.name).toBeDefined();
    expect(error.errors.email).toBeDefined();
    expect(error.errors.passwordHash).toBeDefined();
  });

  it("validates Resume schema rules", () => {
    const validResume = new Resume({
      userId: new mongoose.Types.ObjectId(),
      originalFilename: "resume.pdf",
      fileType: "pdf",
      fileSizeBytes: 102400,
      extractedText: "Sai Vardhan - B.Tech IT Student - React Node.js",
    });
    expect(validResume.validateSync()).toBeUndefined();

    const oversizedResume = new Resume({
      userId: new mongoose.Types.ObjectId(),
      originalFilename: "huge.pdf",
      fileType: "txt",
      fileSizeBytes: 10 * 1024 * 1024,
      extractedText: "test",
    });
    const error = oversizedResume.validateSync();
    expect(error).toBeDefined();
    expect(error.errors.fileType).toBeDefined();
    expect(error.errors.fileSizeBytes).toBeDefined();
  });

  it("validates Analysis schema rules and score bounds", () => {
    const validAnalysis = new Analysis({
      userId: new mongoose.Types.ObjectId(),
      resumeId: new mongoose.Types.ObjectId(),
      overallScore: 82,
      scoreBreakdown: {
        skillsRelevance: 20,
        projectsAndExperience: 21,
        educationAndQualifications: 9,
        structureAndCompleteness: 13,
        keywordRelevance: 11,
        readabilityAndLanguage: 8,
      },
    });
    expect(validAnalysis.validateSync()).toBeUndefined();

    const invalidAnalysis = new Analysis({
      userId: new mongoose.Types.ObjectId(),
      resumeId: new mongoose.Types.ObjectId(),
      overallScore: 150,
    });
    const error = invalidAnalysis.validateSync();
    expect(error).toBeDefined();
    expect(error.errors.overallScore).toBeDefined();
  });

  it("requireDbReady fails fast with 503 outside test mode when database is disconnected", () => {
    const prevVitest = process.env.VITEST;
    const prevNodeEnv = process.env.NODE_ENV;
    const readySpy = vi.spyOn(mongoose.connection, "readyState", "get");

    try {
      delete process.env.VITEST;
      process.env.NODE_ENV = "development";

      readySpy.mockReturnValue(0);
      const nextDisconnected = vi.fn();
      requireDbReady({}, {}, nextDisconnected);
      expect(nextDisconnected).toHaveBeenCalledTimes(1);
      const err = nextDisconnected.mock.calls[0][0];
      expect(err.statusCode).toBe(503);
      expect(err.code).toBe("SERVICE_UNAVAILABLE");

      readySpy.mockReturnValue(1);
      const nextConnected = vi.fn();
      requireDbReady({}, {}, nextConnected);
      expect(nextConnected).toHaveBeenCalledWith();
    } finally {
      readySpy.mockRestore();
      if (prevVitest !== undefined) process.env.VITEST = prevVitest;
      if (prevNodeEnv !== undefined) process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it("extractGeminiResponseText skips thought parts and parseGeminiJson repairs trailing commas and newlines", () => {
    const payload = {
      candidates: [
        {
          content: {
            parts: [
              { thought: true, text: "internal reasoning" },
              { text: "```json\n{\"summary\": \"Line 1\nLine 2\", \"items\": [\"a\", \"b\",],}\n```" },
            ],
          },
        },
      ],
    };

    const extracted = extractGeminiResponseText(payload);
    const parsed = parseGeminiJson(extracted);
    expect(parsed.summary).toBe("Line 1\nLine 2");
    expect(parsed.items).toEqual(["a", "b"]);
  });

  it("requireAdmin rejects non-admin users with 403 FORBIDDEN and allows admins", () => {
    const nextUser = vi.fn();
    requireAdmin({ user: { id: "u1", role: "user" } }, {}, nextUser);
    expect(nextUser.mock.calls[0][0].statusCode).toBe(403);
    expect(nextUser.mock.calls[0][0].code).toBe("FORBIDDEN");

    const nextAdmin = vi.fn();
    requireAdmin({ user: { id: "a1", role: "admin" } }, {}, nextAdmin);
    expect(nextAdmin).toHaveBeenCalledWith();
  });

  it("redactSensitiveText masks Mongo URIs, Google API keys, and Bearer tokens", () => {
    const sample =
      "Failed mongodb+srv://user:secretpass@cluster.mongodb.net/resumeiq with https://api.test?key=mysecret and AIzaSyD1234567890abcdefghijk Bearer eyJhbGciOiJIUzI1NiJ9";
    const redacted = redactSensitiveText(sample);
    expect(redacted).not.toContain("secretpass");
    expect(redacted).not.toContain("mysecret");
    expect(redacted).not.toContain("AIzaSyD");
    expect(redacted).not.toContain("eyJhbGciOiJIUzI1NiJ9");
    expect(redacted).toContain("[REDACTED]");
  });
});
