import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

process.env.JWT_SECRET = "test-super-secret-jwt-key-at-least-32-chars";

import app from "../app.js";
import { User } from "../models/User.js";
import { Resume } from "../models/Resume.js";
import { Analysis } from "../models/Analysis.js";
import { ResumeDraft } from "../models/ResumeDraft.js";
import { signAuthToken } from "../middleware/authMiddleware.js";

describe("ResumeIQ 2.0 Backend Features: Profile, Skill Gap, Analyze+JD & Builder", () => {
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
        targetRole: "Full Stack Engineer",
        experienceLevel: "Student / Fresher",
        preferences: { theme: "light" },
      }),
    });
  });

  it("PATCH /api/auth/profile updates targetRole, experienceLevel, and theme", async () => {
    vi.spyOn(User, "findByIdAndUpdate").mockResolvedValue({
      _id: userId,
      name: "Sai Vardhan",
      email: "sai@example.com",
      targetRole: "Backend Engineer",
      experienceLevel: "Junior (0-2 yrs)",
      preferences: { theme: "dark" },
      createdAt: new Date(),
    });

    const res = await request(app)
      .patch("/api/auth/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        targetRole: "Backend Engineer",
        experienceLevel: "Junior (0-2 yrs)",
        preferences: { theme: "dark" },
      });

    expect(res.status).toBe(200);
    expect(res.body.data.user.targetRole).toBe("Backend Engineer");
    expect(res.body.data.user.preferences.theme).toBe("dark");
  });

  it("PATCH /api/auth/password verifies current password and updates hash", async () => {
    const oldHash = await bcrypt.hash("OldPassword123", 6);
    const mockUserDoc = {
      _id: userId,
      passwordHash: oldHash,
      save: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(User, "findById").mockImplementation(() => ({
      lean: vi.fn().mockResolvedValue({
        _id: userId,
        name: "Sai Vardhan",
        email: "sai@example.com",
      }),
      select: vi.fn().mockResolvedValue(mockUserDoc),
    }));

    const badRes = await request(app)
      .patch("/api/auth/password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "WrongPassword", newPassword: "NewPassword123" });
    expect(badRes.status).toBe(401);

    const okRes = await request(app)
      .patch("/api/auth/password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "OldPassword123", newPassword: "NewPassword123" });
    expect(okRes.status).toBe(200);
    expect(mockUserDoc.save).toHaveBeenCalledTimes(1);
  });

  it("POST /api/analyses/analyze computes skillGapRoadmap and optional initial JD match", async () => {
    const resumeId = new mongoose.Types.ObjectId();
    const analysisId = new mongoose.Types.ObjectId();

    vi.spyOn(Resume, "findOne").mockResolvedValue({
      _id: resumeId,
      userId,
      extractedText: `
        Sai Vardhan
        sai@example.com | 9876543210
        Skills: React, Node.js, MongoDB
        Projects: Built an API dashboard with React and Node.js.
        Education: B.Tech IT 2026
      `,
      parsedData: {
        technicalSkills: ["React", "Node.js", "MongoDB"],
        projects: ["Built an API dashboard with React and Node.js."],
        education: ["B.Tech IT 2026"],
      },
    });

    const createSpy = vi.spyOn(Analysis, "create").mockImplementation(async (doc) => ({
      _id: analysisId,
      ...doc,
      populate: vi.fn().mockResolvedValue(true),
    }));

    const res = await request(app)
      .post("/api/analyses/analyze")
      .set("Authorization", `Bearer ${token}`)
      .send({
        resumeId: resumeId.toString(),
        jobTitle: "Full Stack Intern",
        jobDescription:
          "Looking for an intern skilled in React, Node.js, TypeScript, Docker, and PostgreSQL.",
      });

    expect(res.status).toBe(201);
    const createdPayload = createSpy.mock.calls[0][0];
    expect(createdPayload.skillGapRoadmap.length).toBeGreaterThan(0);
    expect(createdPayload.jobMatchResults.length).toBe(1);
    expect(createdPayload.jobMatchResults[0].missingSkills).toEqual(
      expect.arrayContaining(["TypeScript", "Docker", "PostgreSQL"])
    );
  });

  it("POST /api/builder/drafts and POST /api/builder/enhance-bullet work end-to-end", async () => {
    const draftId = new mongoose.Types.ObjectId();
    vi.spyOn(ResumeDraft, "create").mockResolvedValue({
      _id: draftId,
      userId,
      title: "SDE Placement Resume",
      template: "modern",
      skills: ["React", "Node.js"],
    });

    const createRes = await request(app)
      .post("/api/builder/drafts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "SDE Placement Resume",
        template: "modern",
        contact: { fullName: "Sai Vardhan", email: "sai@example.com" },
        skills: ["React", "Node.js"],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.draft.template).toBe("modern");

    const enhanceRes = await request(app)
      .post("/api/builder/enhance-bullet")
      .set("Authorization", `Bearer ${token}`)
      .send({
        bullet: "Worked on building REST API in Node.js for user auth",
        role: "Backend Engineer",
      });

    expect(enhanceRes.status).toBe(200);
    expect(enhanceRes.body.data.improvedBullet).toBeTruthy();
    expect(enhanceRes.body.data.tips.length).toBeGreaterThan(0);

    const summaryRes = await request(app)
      .post("/api/builder/generate-summary")
      .set("Authorization", `Bearer ${token}`)
      .send({
        headline: "Full Stack Engineer",
        skills: ["React", "Node.js", "PostgreSQL"],
        projectHighlights: ["Distributed Task Queue (TypeScript, Redis)"],
      });

    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.summary).toContain("Full Stack Engineer");

    const evalRes = await request(app)
      .post("/api/builder/evaluate")
      .set("Authorization", `Bearer ${token}`)
      .send({
        draft: {
          title: "Test Draft",
          template: "jake-classic",
          contact: { fullName: "Sai", email: "sai@example.com", phone: "9876543210" },
          summary: "Full stack engineer building React and Node.js applications.",
          skills: ["React", "Node.js", "MongoDB"],
          projects: [
            {
              name: "API Dashboard",
              techStack: "React, Node.js",
              bullets: ["Built REST API endpoints reducing latency by 25% across 200+ users."],
            },
          ],
          education: [{ degree: "B.Tech IT", institution: "ABC", duration: "2022-2026", grade: "8.9" }],
        },
        jobTitle: "Backend Engineer",
        jobDescription:
          "Seeking a Backend Engineer proficient in Node.js, PostgreSQL, Docker, and Kubernetes.",
      });

    expect(evalRes.status).toBe(200);
    expect(evalRes.body.data.analysis.overallScore).toBeGreaterThan(0);
    expect(evalRes.body.data.jobMatch.missingSkills).toEqual(
      expect.arrayContaining(["PostgreSQL", "Docker", "Kubernetes"])
    );

    const standaloneRes = await request(app)
      .post("/api/builder/build-from-details")
      .set("Authorization", `Bearer ${token}`)
      .send({
        targetRole: "Backend Engineer",
        template: "compact-fresher",
        extraDetails:
          "Built a distributed cache service with Redis and Go handling 800+ req/sec. Technical Lead of College Coding Club mentoring 50 students.",
        extraSkills: ["Go", "Redis", "Docker"],
        coursework: ["Data Structures", "Operating Systems", "DBMS"],
        languages: ["English", "Hindi"],
        customHeading: "Competitive Programming",
        customItems: ["Solved 300+ DSA problems on LeetCode"],
      });

    expect(standaloneRes.status).toBe(200);
    expect(standaloneRes.body.data.draft.skills).toEqual(
      expect.arrayContaining(["Go", "Redis", "Docker"])
    );
    expect(standaloneRes.body.data.draft.coursework).toEqual(
      expect.arrayContaining(["Data Structures", "Operating Systems", "DBMS"])
    );
    expect(standaloneRes.body.data.draft.languages).toEqual(
      expect.arrayContaining(["English", "Hindi"])
    );
    expect(standaloneRes.body.data.draft.leadership.length).toBeGreaterThan(0);
    expect(standaloneRes.body.data.draft.customSections[0].heading).toBe("Competitive Programming");
  });
});
