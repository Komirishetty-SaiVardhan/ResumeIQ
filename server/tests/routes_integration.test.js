import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

process.env.JWT_SECRET = "test-super-secret-jwt-key-at-least-32-chars";

import app from "../app.js";
import { User } from "../models/User.js";
import { Resume } from "../models/Resume.js";
import { Analysis } from "../models/Analysis.js";
import { signAuthToken } from "../middleware/authMiddleware.js";

const SAMPLE_RESUME = {
  _id: new mongoose.Types.ObjectId(),
  originalFilename: "sai_resume.pdf",
  fileType: "pdf",
  fileSizeBytes: 51200,
  extractedText: `
    Sai Vardhan
    sai@example.com | +91 9876543210
    Skills: React, Node.js, TypeScript, MongoDB, Docker, Git
    Experience: Software Intern - Built REST API endpoints improving speed by 30%.
    Projects: AI Resume Analyzer using React and Express.js.
    Education: B.Tech IT, 2026
  `,
  parsedData: {
    fullName: "Sai Vardhan",
    email: "sai@example.com",
    technicalSkills: ["React", "Node.js", "TypeScript", "MongoDB", "Docker", "Git"],
    projects: ["AI Resume Analyzer using React and Express.js."],
    workExperience: ["Software Intern - Built REST API endpoints improving speed by 30%."],
    education: ["B.Tech IT, 2026"],
  },
};

describe("API Route Integration: Analyses & Job Description Matching", () => {
  let userId;
  let token;

  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.GEMINI_API_KEY;
    userId = new mongoose.Types.ObjectId();
    token = signAuthToken(userId);

    vi.spyOn(User, "findById").mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: userId,
        name: "Sai Vardhan",
        email: "sai@example.com",
      }),
    });
  });

  it("POST /api/analyses/analyze scores an owned resume and returns disclaimer", async () => {
    const resumeId = SAMPLE_RESUME._id;
    const analysisId = new mongoose.Types.ObjectId();

    vi.spyOn(Resume, "findOne").mockResolvedValue({ ...SAMPLE_RESUME, userId });

    const createdDoc = {
      _id: analysisId,
      userId,
      resumeId,
      overallScore: 78,
      scoreBreakdown: {
        skillsRelevance: 18,
        projectsAndExperience: 19,
        educationAndQualifications: 8,
        structureAndCompleteness: 13,
        keywordRelevance: 12,
        readabilityAndLanguage: 8,
      },
      analysisSource: "rule-based",
      populate: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(Analysis, "create").mockResolvedValue(createdDoc);

    const res = await request(app)
      .post("/api/analyses/analyze")
      .set("Authorization", `Bearer ${token}`)
      .send({ resumeId: resumeId.toString() });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.analysis._id).toBe(analysisId.toString());
    expect(res.body.data.disclaimer).toMatch(/estimated/i);
  });

  it("POST /api/analyses/:id/job-match validates JD length and persists match result", async () => {
    const analysisId = new mongoose.Types.ObjectId();

    const badRes = await request(app)
      .post(`/api/analyses/${analysisId}/job-match`)
      .set("Authorization", `Bearer ${token}`)
      .send({ jobTitle: "Dev", jobDescription: "Too short" });

    expect(badRes.status).toBe(400);
    expect(badRes.body.error.code).toBe("VALIDATION_ERROR");

    const mockAnalysisDoc = {
      _id: analysisId,
      userId,
      resumeId: SAMPLE_RESUME._id,
      jobMatchResults: [],
      save: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(Analysis, "findOne").mockResolvedValue(mockAnalysisDoc);
    vi.spyOn(Resume, "findOne").mockResolvedValue({ ...SAMPLE_RESUME, userId });

    const okRes = await request(app)
      .post(`/api/analyses/${analysisId}/job-match`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        jobTitle: "Full Stack Engineer",
        jobDescription:
          "Looking for a Full Stack Engineer proficient in React, Node.js, TypeScript, MongoDB, and Kubernetes to build REST API services.",
      });

    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);
    expect(okRes.body.data.jobMatch.jobTitle).toBe("Full Stack Engineer");
    expect(okRes.body.data.jobMatch.matchingSkills).toEqual(
      expect.arrayContaining(["React", "Node.js", "TypeScript", "MongoDB"])
    );
    expect(okRes.body.data.jobMatch.missingSkills).toContain("Kubernetes");
    expect(mockAnalysisDoc.save).toHaveBeenCalledTimes(1);
  });
});
