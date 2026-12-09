import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

process.env.JWT_SECRET = "test-super-secret-jwt-key-at-least-32-chars";

import app from "../app.js";
import { User } from "../models/User.js";
import { signAuthToken } from "../middleware/authMiddleware.js";
import { RESUME_SCORING_RUBRIC } from "../config/scoringConfig.js";
import { parseResumeText } from "../services/resumeParserService.js";
import { runRuleBasedAnalysis } from "../services/ruleBasedAnalyzerService.js";
import { analyzeResumeWithAI } from "../services/geminiAnalysisService.js";
import { evaluateJobMatch } from "../services/jobMatchService.js";
import { extractTextFromBuffer } from "../services/fileExtractorService.js";

const SAMPLE_RESUME_TEXT = `
Sai Vardhan
sai.vardhan@example.com | +91 9876543210 | github.com/saivardhan | linkedin.com/in/saivardhan

Summary
Full-stack software engineering student passionate about building scalable web applications.

Technical Skills
JavaScript, TypeScript, React, Node.js, Express.js, MongoDB, PostgreSQL, Docker, Git, Tailwind CSS, C++

Experience
Software Engineering Intern - Acme Tech (May 2025 - Aug 2025)
- Built REST API endpoints in Node.js and Express.js, reducing average latency by 35% for 200+ daily users.
- Collaborated with frontend team using React and TypeScript in Agile sprints.

Projects
AI Resume Analyzer
- Designed and deployed a full-stack resume scoring platform with React, MongoDB, and Gemini API.
- Automated PDF and DOCX parsing pipelines improving extraction accuracy by 40%.

Education
B.Tech in Information Technology, ABC Institute of Technology, 2026, CGPA: 8.9

Certifications
AWS Cloud Practitioner
`;

describe("Phases 3-5: Parsing, Analysis Engine, JD Matching & Route Guards", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.GEMINI_API_KEY;
  });

  it("parses resume text into structured contact, skills, experience, projects, and education", () => {
    const parsed = parseResumeText(SAMPLE_RESUME_TEXT);

    expect(parsed.fullName).toBe("Sai Vardhan");
    expect(parsed.email).toBe("sai.vardhan@example.com");
    expect(parsed.phone).toContain("9876543210");
    expect(parsed.technicalSkills).toEqual(
      expect.arrayContaining(["JavaScript", "TypeScript", "React", "Node.js", "MongoDB", "Docker", "C++"])
    );
    expect(parsed.education.length).toBeGreaterThan(0);
    expect(parsed.workExperience.length).toBeGreaterThan(0);
    expect(parsed.internships.length).toBeGreaterThan(0);
    expect(parsed.projects.length).toBeGreaterThan(0);
    expect(parsed.certifications.length).toBeGreaterThan(0);
  });

  it("computes rule-based score breakdown within rubric bounds and sums accurately", () => {
    const parsedData = parseResumeText(SAMPLE_RESUME_TEXT);
    const analysis = runRuleBasedAnalysis({
      extractedText: SAMPLE_RESUME_TEXT,
      parsedData,
    });

    expect(analysis.analysisSource).toBe("rule-based");
    expect(analysis.overallScore).toBeGreaterThanOrEqual(50);
    expect(analysis.overallScore).toBeLessThanOrEqual(100);

    let sum = 0;
    for (const [key, config] of Object.entries(RESUME_SCORING_RUBRIC)) {
      const value = analysis.scoreBreakdown[key];
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(config.maxPoints);
      sum += value;
    }
    expect(analysis.overallScore).toBe(sum);
    expect(["High", "Moderate", "Low"]).toContain(analysis.atsSuggestions.atsCompatibility.rating);
    expect(analysis.atsSuggestions.actionableSuggestions.length).toBeGreaterThan(0);
  });

  it("falls back to rule-based analysis when Gemini API fails or is unconfigured", async () => {
    const parsedData = parseResumeText(SAMPLE_RESUME_TEXT);
    const fallbackResult = await analyzeResumeWithAI({
      extractedText: SAMPLE_RESUME_TEXT,
      parsedData,
    });
    expect(fallbackResult.analysisSource).toBe("rule-based");

    process.env.GEMINI_API_KEY = "fake-valid-looking-key-for-mock-test";
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network error"));

    const errorFallback = await analyzeResumeWithAI({
      extractedText: SAMPLE_RESUME_TEXT,
      parsedData,
    });
    expect(errorFallback.analysisSource).toBe("rule-based");
    delete process.env.GEMINI_API_KEY;
  });

  it("evaluates Job Description alignment with matching/missing skills and weighted score", () => {
    const parsedData = parseResumeText(SAMPLE_RESUME_TEXT);
    const match = evaluateJobMatch(
      { extractedText: SAMPLE_RESUME_TEXT, parsedData },
      {
        jobTitle: "Full Stack Developer",
        jobDescription:
          "We are hiring a Full Stack Developer with strong experience in React, Node.js, MongoDB, TypeScript, Kubernetes, and GraphQL to build scalable REST API microservices.",
      }
    );

    expect(match.jobTitle).toBe("Full Stack Developer");
    expect(match.matchScore).toBeGreaterThan(0);
    expect(match.matchScore).toBeLessThanOrEqual(100);
    expect(match.matchingSkills).toEqual(
      expect.arrayContaining(["React", "Node.js", "MongoDB", "TypeScript"])
    );
    expect(match.missingSkills).toEqual(expect.arrayContaining(["Kubernetes", "GraphQL"]));
    expect(match.relevantProjects.length).toBeGreaterThan(0);
    expect(match.suggestions.length).toBeGreaterThan(0);
  });

  it("rejects empty buffers and unsupported file formats safely", async () => {
    await expect(extractTextFromBuffer(Buffer.alloc(0), "pdf")).rejects.toThrow(/empty/i);
    await expect(extractTextFromBuffer(Buffer.from("hello"), "txt")).rejects.toThrow(/Unsupported/i);

    const fakeId = new mongoose.Types.ObjectId();
    const token = signAuthToken(fakeId);
    vi.spyOn(User, "findById").mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: fakeId,
        name: "Sai Vardhan",
        email: "sai@example.com",
      }),
    });

    const res = await request(app)
      .post("/api/resumes/upload")
      .set("Authorization", `Bearer ${token}`)
      .attach("resume", Buffer.from("plain text"), {
        filename: "notes.txt",
        contentType: "text/plain",
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_FILE_TYPE");
  });
});
