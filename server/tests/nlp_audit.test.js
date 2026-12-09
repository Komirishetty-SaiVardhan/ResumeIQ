import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

process.env.JWT_SECRET = "test-super-secret-jwt-key-at-least-32-chars";

import app from "../app.js";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { Resume } from "../models/Resume.js";
import { Analysis } from "../models/Analysis.js";
import { ResumeDraft } from "../models/ResumeDraft.js";
import { signAuthToken } from "../middleware/authMiddleware.js";
import { extractTextFromBuffer } from "../services/fileExtractorService.js";
import { parseResumeText } from "../services/resumeParserService.js";
import { executeNlpPipeline } from "../services/pythonNlpService.js";
import { runRuleBasedAnalysis } from "../services/ruleBasedAnalyzerService.js";
import { analyzeResumeWithAI } from "../services/geminiAnalysisService.js";
import { evaluateJobMatch } from "../services/jobMatchService.js";

/**
 * Generates a valid minimal PDF 1.4 binary buffer containing selectable text.
 */
function buildValidPdfBuffer(text) {
  const safeText = text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const streamContent = `BT\n/F1 12 Tf\n72 720 Td\n(${safeText}) Tj\nET`;

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Generates a valid uncompressed ZIP (DOCX) archive buffer readable by mammoth.
 */
function buildValidDocxBuffer(text) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const files = [
    {
      name: "[Content_Types].xml",
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
        "utf8"
      ),
    },
    {
      name: "_rels/.rels",
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
        "utf8"
      ),
    },
    {
      name: "word/document.xml",
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${escaped}</w:t></w:r></w:p></w:body></w:document>`,
        "utf8"
      ),
    },
  ];

  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, "utf8");
    const crc = crc32(file.data);
    const size = file.data.length;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(size, 18);
    localHeader.writeUInt32LE(size, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(size, 20);
    centralHeader.writeUInt32LE(size, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    localParts.push(localHeader, nameBuf, file.data);
    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + size;
  }

  const centralDir = Buffer.concat(centralParts);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(files.length, 8);
  endRecord.writeUInt16LE(files.length, 10);
  endRecord.writeUInt32LE(centralDir.length, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, endRecord]);
}

const STRONG_RESUME_TEXT = `
Sai Vardhan
sai@example.com | +91 9876543210 | github.com/saivardhan | linkedin.com/in/saivardhan | Hyderabad
Summary
Full-stack software engineer at Acme Cloud Systems building React, TypeScript, Node.js, and PostgreSQL web platforms.
Skills
JavaScript, TypeScript, React, Node.js, PostgreSQL, Docker, Git, REST API, CI/CD, Jest
Experience
Software Engineering Intern — Acme Cloud Systems (May 2025 - Aug 2025)
- Built REST API endpoints in Node.js reducing p95 latency by 32% for 1,500+ users.
- Automated Docker deployments and CI/CD pipelines cutting release time by 40%.
Projects
AI Resume Intelligence Platform
- Engineered full-stack dashboard using React, TypeScript, and MongoDB.
Education
B.Tech Information Technology, ABC Institute of Technology, 2026, CGPA: 8.9
Certifications
AWS Certified Cloud Practitioner
`;

const FRESHER_RESUME_TEXT = `
Ananya Rao
ananya@example.com | +91 9000011111 | linkedin.com/in/ananyarao
Summary
Computer Science student passionate about frontend web development.
Skills
JavaScript, React, HTML, CSS, MongoDB
Projects
Student Task Tracker
- Built a to-do web application using React and MongoDB.
Education
B.Tech Computer Science, 2026, CGPA: 8.2
`;

const WEAK_RESUME_TEXT = `
Kiran Patel
kiran@example.com
Education
B.Sc Mathematics, 2025
Skills
HTML, CSS
Projects
Static webpage for college club.
`;

const FULLSTACK_JD =
  "Hiring a Full Stack Software Engineer skilled in TypeScript, React, Node.js, PostgreSQL, Docker, REST API, and CI/CD to build scalable cloud applications.";

const JAVA_DEVOPS_JD =
  "Seeking a Senior Cloud Platform Engineer with Java, Spring Boot, Kubernetes, Terraform, AWS, and Kafka microservices experience.";

describe("NLP Integration Audit: PDF/DOCX Extraction, Python NLP, ATS Scoring, Gemini & Status", () => {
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

  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
  });

  it("extracts readable text from real PDF and real DOCX buffers", async () => {
    const pdfText = "Sai Vardhan Full Stack Engineer React Node.js PostgreSQL TypeScript";
    const pdfBuf = buildValidPdfBuffer(pdfText);
    const extractedPdf = await extractTextFromBuffer(pdfBuf, "pdf");
    expect(extractedPdf).toContain("Sai Vardhan");
    expect(extractedPdf).toContain("PostgreSQL");

    const docxText = "Ananya Rao Software Developer JavaScript React MongoDB B.Tech 2026";
    const docxBuf = buildValidDocxBuffer(docxText);
    const extractedDocx = await extractTextFromBuffer(docxBuf, "docx");
    expect(extractedDocx).toContain("Ananya Rao");
    expect(extractedDocx).toContain("MongoDB");
  }, 15000);

  it("executes Python Scikit-learn TF-IDF & cosine similarity across 3 resumes & 2 JDs", async () => {
    const strongParsed = parseResumeText(STRONG_RESUME_TEXT);
    const fresherParsed = parseResumeText(FRESHER_RESUME_TEXT);
    const weakParsed = parseResumeText(WEAK_RESUME_TEXT);

    const nlpStrongMatch = await executeNlpPipeline({
      mode: "analyze",
      resumeText: STRONG_RESUME_TEXT,
      jobDescription: FULLSTACK_JD,
      resumeSkills: strongParsed.technicalSkills.join(" "),
      jdSkills: "TypeScript React Node.js PostgreSQL Docker REST API CI/CD",
    });

    const nlpWeakMismatch = await executeNlpPipeline({
      mode: "analyze",
      resumeText: WEAK_RESUME_TEXT,
      jobDescription: JAVA_DEVOPS_JD,
      resumeSkills: weakParsed.technicalSkills.join(" "),
      jdSkills: "Java Spring Boot Kubernetes Terraform AWS",
    });

    expect(nlpStrongMatch.tfidf.active).toBe(true);
    expect(nlpStrongMatch.tfidf.engine).toMatch(/scikit-learn/i);
    expect(nlpStrongMatch.tfidf.cosineSimilarity).toBeGreaterThan(
      nlpWeakMismatch.tfidf.cosineSimilarity
    );
    expect(nlpStrongMatch.tfidf.skillsCosineSimilarity).toBeGreaterThan(0.5);
    expect(nlpStrongMatch.tfidf.topJdTerms.length).toBeGreaterThan(0);
    expect(nlpStrongMatch.tfidf.explanation).toMatch(/TF-IDF cosine similarity/i);

    expect(nlpStrongMatch.nltk.active).toBe(true);
    expect(nlpStrongMatch.nltk.tokenCount).toBeGreaterThan(15);
    expect(nlpStrongMatch.spacy.active).toBe(true);
    expect(nlpStrongMatch.spacy.entities.length).toBeGreaterThan(0);

    const strongAnalysis = runRuleBasedAnalysis(
      { extractedText: STRONG_RESUME_TEXT, parsedData: strongParsed },
      { jobDescription: FULLSTACK_JD, nlpOutput: nlpStrongMatch }
    );
    const fresherAnalysis = runRuleBasedAnalysis({
      extractedText: FRESHER_RESUME_TEXT,
      parsedData: fresherParsed,
    });
    const weakAnalysis = runRuleBasedAnalysis(
      { extractedText: WEAK_RESUME_TEXT, parsedData: weakParsed },
      { jobDescription: JAVA_DEVOPS_JD, nlpOutput: nlpWeakMismatch }
    );

    expect(strongAnalysis.overallScore).toBeGreaterThan(fresherAnalysis.overallScore);
    expect(fresherAnalysis.overallScore).toBeGreaterThan(weakAnalysis.overallScore);
    expect(strongAnalysis.scoreDeductions.length).toBeGreaterThan(0);
    expect(strongAnalysis.bulletSuggestions.length).toBeGreaterThan(0);

    const jobMatchGood = evaluateJobMatch(
      { extractedText: STRONG_RESUME_TEXT, parsedData: strongParsed },
      { jobTitle: "Full Stack Engineer", jobDescription: FULLSTACK_JD, nlpOutput: nlpStrongMatch }
    );
    const jobMatchBad = evaluateJobMatch(
      { extractedText: WEAK_RESUME_TEXT, parsedData: weakParsed },
      { jobTitle: "Cloud Platform", jobDescription: JAVA_DEVOPS_JD, nlpOutput: nlpWeakMismatch }
    );

    expect(jobMatchGood.matchScore).toBeGreaterThan(70);
    expect(jobMatchBad.matchScore).toBeLessThan(20);
    expect(jobMatchBad.missingSkills).toEqual(
      expect.arrayContaining(["Java", "Spring Boot", "Kubernetes", "Terraform", "AWS"])
    );
  });

  it("passes actual NLP results into Gemini prompt and handles response safely", async () => {
    process.env.GEMINI_API_KEY = "fake-key-for-prompt-inspection-test";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    scoreBreakdown: {
                      skillsRelevance: 20,
                      projectsAndExperience: 19,
                      educationAndQualifications: 8,
                      structureAndCompleteness: 13,
                      keywordRelevance: 11,
                      readabilityAndLanguage: 8,
                    },
                    skillAnalysis: {
                      technicalSkills: ["React", "Node.js", "TypeScript"],
                      softSkills: [],
                      missingRecommendedSkills: ["AWS", "Jest"],
                    },
                    skillGapRoadmap: [],
                    bulletSuggestions: [
                      "Highlight horizontal scaling or concurrency metrics in your AI Resume Intelligence Platform bullet.",
                    ],
                    atsSuggestions: {
                      atsCompatibility: { rating: "High", summary: "Clean structure" },
                      educationSummary: "B.Tech IT",
                      experienceSummary: "1 internship",
                      projectQualityAssessment: "Solid",
                      missingSections: [],
                      weakPoints: [],
                      grammarSuggestions: [],
                      formattingRecommendations: [],
                      actionableSuggestions: ["Add unit testing"],
                    },
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const strongParsed = parseResumeText(STRONG_RESUME_TEXT);
    const result = await analyzeResumeWithAI(
      { extractedText: STRONG_RESUME_TEXT, parsedData: strongParsed },
      { jobDescription: FULLSTACK_JD }
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const sentBody = JSON.parse(fetchSpy.mock.calls[0][1].body);
    const promptText = sentBody.contents[0].parts[0].text;

    expect(promptText).toContain("TF-IDF Engine: scikit-learn");
    expect(promptText).toContain("TF-IDF Cosine Similarity:");
    expect(promptText).toContain("Top TF-IDF JD Terms:");
    expect(result.tfidfMetrics.engine).toMatch(/scikit-learn/i);
    expect(result.bulletSuggestions.length).toBeGreaterThan(0);
    delete process.env.GEMINI_API_KEY;
  });

  it("GET /api/analyses/engine-status and GET /api/admin/diagnostics enforce admin RBAC and return runtime status", async () => {
    const prevEnvKey = process.env.GEMINI_API_KEY;
    const prevConfigKey = env.geminiApiKey;
    delete process.env.GEMINI_API_KEY;
    env.geminiApiKey = "";

    try {
      // 1. Normal user must be blocked with 403 FORBIDDEN
      const userBlockedEngine = await request(app)
        .get("/api/analyses/engine-status")
        .set("Authorization", `Bearer ${token}`);
      expect(userBlockedEngine.status).toBe(403);
      expect(userBlockedEngine.body.error.code).toBe("FORBIDDEN");

      const userBlockedAdmin = await request(app)
        .get("/api/admin/diagnostics")
        .set("Authorization", `Bearer ${token}`);
      expect(userBlockedAdmin.status).toBe(403);
      expect(userBlockedAdmin.body.error.code).toBe("FORBIDDEN");

      // 2. Admin user receives full runtime diagnostics
      vi.spyOn(User, "findById").mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          _id: userId,
          name: "Admin User",
          email: "admin@example.com",
          role: "admin",
        }),
      });
      vi.spyOn(User, "countDocuments").mockResolvedValue(4);
      vi.spyOn(Resume, "countDocuments").mockResolvedValue(7);
      vi.spyOn(Analysis, "countDocuments").mockResolvedValue(5);
      vi.spyOn(ResumeDraft, "countDocuments").mockResolvedValue(2);
      vi.spyOn(User, "find").mockReturnValue({
        select: vi.fn().mockReturnValue({
          sort: vi.fn().mockReturnValue({
            limit: vi.fn().mockReturnValue({
              lean: vi.fn().mockResolvedValue([
                {
                  _id: userId,
                  name: "Admin User",
                  email: "admin@example.com",
                  role: "admin",
                  experienceLevel: "Mid-Level (2-5 yrs)",
                  createdAt: new Date(),
                },
              ]),
            }),
          }),
        }),
      });

      vi.spyOn(Resume, "findOne").mockReturnValue({
        sort: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue({
              originalFilename: "candidate.pdf",
              fileType: "pdf",
              extractionStatus: "Success",
              extractionEngine: "pdf-parse",
              extractedText: STRONG_RESUME_TEXT,
            }),
          }),
        }),
      });

      const res = await request(app)
        .get("/api/analyses/engine-status")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.pdfTextExtraction.status).toBe("Success");
      expect(res.body.data.tfidf.label).toBe("Active");
      expect(res.body.data.cosineSimilarity.label).toBe("Active");
      expect(res.body.data.tfidf.detail).toMatch(/scikit-learn/i);
      expect(res.body.data.spacy.label).toBe("Active");
      expect(res.body.data.nltk.label).toBe("Active");
      expect(res.body.data.semanticMatching.active).toBe(true);
      expect(res.body.data.semanticMatching.label).toBe("Active");
      expect(res.body.data.geminiApi.label).toBe("Disconnected");

      const adminRes = await request(app)
        .get("/api/admin/diagnostics")
        .set("Authorization", `Bearer ${token}`);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.data.engines.spacy.label).toBe("Active");
      expect(adminRes.body.data.metrics.totalUsers).toBe(4);
      expect(adminRes.body.data.users.length).toBe(1);
      expect(adminRes.body.data.users[0].passwordHash).toBeUndefined();
      expect(JSON.stringify(adminRes.body)).not.toContain("mongodb+srv://");

      const selfDemote = await request(app)
        .patch(`/api/admin/users/${userId.toString()}/role`)
        .set("Authorization", `Bearer ${token}`)
        .send({ role: "user" });
      expect(selfDemote.status).toBe(400);
    } finally {
      if (prevEnvKey !== undefined) {
        process.env.GEMINI_API_KEY = prevEnvKey;
      }
      env.geminiApiKey = prevConfigKey;
    }
  });

  it("executes full HTTP E2E workflow: PDF/DOCX upload -> NLP analyze -> Builder evaluate", async () => {
    const resumeId = new mongoose.Types.ObjectId();
    const analysisId = new mongoose.Types.ObjectId();
    let storedResume = null;

    vi.spyOn(Resume, "create").mockImplementation(async (doc) => {
      storedResume = { _id: resumeId, ...doc };
      return storedResume;
    });

    const pdfBuf = buildValidPdfBuffer(
      "Sai Vardhan Full Stack Engineer React TypeScript Node.js PostgreSQL Docker REST API B.Tech 2026"
    );

    const uploadRes = await request(app)
      .post("/api/resumes/upload")
      .set("Authorization", `Bearer ${token}`)
      .attach("resume", pdfBuf, {
        filename: "sai_resume.pdf",
        contentType: "application/pdf",
      });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.resume.extractionStatus).toBe("Success");
    expect(uploadRes.body.data.resume.parsedData.technicalSkills).toEqual(
      expect.arrayContaining(["React", "TypeScript", "Node.js", "PostgreSQL", "Docker"])
    );

    vi.spyOn(Resume, "findOne").mockResolvedValue(storedResume);
    let storedAnalysis = null;
    vi.spyOn(Analysis, "create").mockImplementation(async (doc) => {
      storedAnalysis = {
        _id: analysisId,
        ...doc,
        populate: vi.fn().mockResolvedValue(true),
      };
      return storedAnalysis;
    });

    const analyzeRes = await request(app)
      .post("/api/analyses/analyze")
      .set("Authorization", `Bearer ${token}`)
      .send({
        resumeId: resumeId.toString(),
        jobTitle: "Full Stack Engineer",
        jobDescription: FULLSTACK_JD,
      });

    expect(analyzeRes.status).toBe(201);
    expect(analyzeRes.body.data.analysis.tfidfMetrics.engine).toMatch(/scikit-learn/i);
    expect(analyzeRes.body.data.analysis.jobMatchResults).toHaveLength(1);
    expect(analyzeRes.body.data.analysis.overallScore).toBeLessThan(100);
    expect(analyzeRes.body.data.analysis.nlpPipelineStatus.tfidfKeywordAnalysis.active).toBe(true);
  });
});
