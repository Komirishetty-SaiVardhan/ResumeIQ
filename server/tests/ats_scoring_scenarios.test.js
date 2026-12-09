import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { parseResumeText } from "../services/resumeParserService.js";
import { runRuleBasedAnalysis } from "../services/ruleBasedAnalyzerService.js";
import { analyzeResumeWithAI } from "../services/geminiAnalysisService.js";
import { evaluateJobMatch } from "../services/jobMatchService.js";
import { extractTextFromBuffer } from "../services/fileExtractorService.js";

const RESUME_FEW_SKILLS = `
Rahul Kumar
rahul@example.com
Education
B.Sc Computer Science, 2025
Skills
HTML, CSS
Projects
Simple Calculator
I made a calculator webpage for my college assignment.
`;

const RESUME_FRESHER_BASIC = `
Ananya Sharma
ananya.sharma@example.com | +91 9876543210 | linkedin.com/in/ananyasharma
Summary
Computer Science undergraduate seeking an entry-level software developer role.
Skills
JavaScript, React, Node.js, MongoDB, HTML, CSS
Projects
Student Notes App
- Built a web application for sharing lecture notes using React and Node.js.
- Designed MongoDB schemas for storing student notes and user profiles.
Education
B.Tech in Computer Science, XYZ University, 2026, Class XII: 92%, CGPA: 8.4
`;

const RESUME_STRONG = `
Sai Vardhan
sai.vardhan@example.com | +91 9876543210 | github.com/saivardhan | linkedin.com/in/saivardhan
Summary
Full-stack software engineer with production internship experience building scalable TypeScript, Node.js, and React platforms.
Technical Skills
JavaScript, TypeScript, React, Next.js, Node.js, Express.js, MongoDB, PostgreSQL, Docker, Git, REST API, AWS, Jest, CI/CD, Tailwind CSS
Experience
Software Engineering Intern — CloudScale Labs (May 2025 - Aug 2025)
- Architected REST API services in TypeScript and Express.js, reducing p95 latency by 38% across 5,000+ daily requests.
- Automated Docker and GitHub Actions CI/CD pipelines, cutting deployment time by 45%.
- Collaborated in Agile sprints with cross-functional teams using Git and Jest integration tests.
Projects
Distributed Task Queue & Analytics Dashboard
- Built an event-driven job scheduler with Node.js, PostgreSQL, and React serving 1,200+ active users.
- Optimized SQL indexing and caching strategies, improving dashboard query throughput by 3x.
Education
B.Tech in Information Technology, ABC Institute of Technology, 2026, CGPA: 9.1
Certifications
AWS Certified Cloud Practitioner
MongoDB Developer Associate
`;

const RESUME_FRONTEND_ONLY = `
Meera Nair
meera@example.com | +91 9123456789 | github.com/meeranair
Summary
Frontend developer specializing in responsive UI components and design systems.
Technical Skills
React, JavaScript, HTML, CSS, Tailwind CSS, Vite
Projects
Portfolio Builder
- Built responsive UI themes with React and Tailwind CSS, improving Lighthouse score by 25%.
Education
B.E. Information Science, 2025, CGPA: 8.5
`;

describe("ATS Scoring Engine Audit — 5 Resume Scenarios & Hybrid Gemini Validation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
  });

  it("Scenario A: Empty or invalid resume is rejected on upload and scores 0 in analyzer", async () => {
    await expect(extractTextFromBuffer(Buffer.alloc(0), "pdf")).rejects.toThrow(/empty/i);
    await expect(extractTextFromBuffer(Buffer.from("short text"), "txt")).rejects.toThrow();

    const emptyResult = runRuleBasedAnalysis({
      extractedText: "too short",
      parsedData: {},
    });

    expect(emptyResult.overallScore).toBe(0);
    expect(emptyResult.atsSuggestions.atsCompatibility.rating).toBe("Low");
    expect(emptyResult.scoreExplanations.structureAndCompleteness).toMatch(/word/i);
    expect(emptyResult.nlpPipelineStatus.spacyNer.active).toBe(false);
    expect(emptyResult.nlpPipelineStatus.tfidfKeywordAnalysis.active).toBe(true);
  });

  it("Scenario B: Resume with very few technical skills scores low and surfaces missing skills", () => {
    const parsedData = parseResumeText(RESUME_FEW_SKILLS);
    const result = runRuleBasedAnalysis({
      extractedText: RESUME_FEW_SKILLS,
      parsedData,
    });

    expect(result.overallScore).toBeGreaterThan(10);
    expect(result.overallScore).toBeLessThan(45);
    expect(result.scoreBreakdown.skillsRelevance).toBeLessThan(10);
    expect(result.skillAnalysis.missingRecommendedSkills.length).toBeGreaterThanOrEqual(5);
  });

  it("Scenario C: Fresher resume with basic projects (no experience/metrics) scores mid-range, ignoring academic %", () => {
    const parsedData = parseResumeText(RESUME_FRESHER_BASIC);
    const result = runRuleBasedAnalysis({
      extractedText: RESUME_FRESHER_BASIC,
      parsedData,
    });

    // Academic "92%" must NOT inflate impact metrics
    expect(result.scoreExplanations.projectsAndExperience).toContain("0 non-academic quantified metric");
    expect(result.overallScore).toBeGreaterThanOrEqual(38);
    expect(result.overallScore).toBeLessThan(68);
    expect(result.scoreBreakdown.projectsAndExperience).toBeLessThanOrEqual(12);
    expect(result.atsSuggestions.weakPoints.some((w) => /experience|internship/i.test(w))).toBe(true);
  });

  it("Scenario D: Strong resume scores significantly higher than fresher/weak resumes with honest explanations", () => {
    const fresherResult = runRuleBasedAnalysis({
      extractedText: RESUME_FRESHER_BASIC,
      parsedData: parseResumeText(RESUME_FRESHER_BASIC),
    });

    const strongParsed = parseResumeText(RESUME_STRONG);
    const strongResult = runRuleBasedAnalysis({
      extractedText: RESUME_STRONG,
      parsedData: strongParsed,
    });

    expect(strongResult.overallScore).toBeGreaterThan(fresherResult.overallScore + 20);
    expect(strongResult.overallScore).toBeGreaterThanOrEqual(75);
    expect(strongResult.overallScore).toBeLessThanOrEqual(98);
    expect(strongResult.tfidfMetrics.cosineSimilarity).toBeGreaterThan(0.2);
    expect(Object.keys(strongResult.scoreExplanations)).toHaveLength(6);
  });

  it("Scenario E: Resume mismatched against supplied Job Description gets low JD alignment and honest missing skills", () => {
    const parsedData = parseResumeText(RESUME_FRONTEND_ONLY);
    const javaCloudJd =
      "Seeking a Senior Backend Cloud Engineer with deep experience in Java, Spring Boot, Kubernetes, Terraform, PostgreSQL, Redis, and AWS microservices deployment.";

    const match = evaluateJobMatch(
      { extractedText: RESUME_FRONTEND_ONLY, parsedData },
      { jobTitle: "Senior Backend Cloud Engineer", jobDescription: javaCloudJd }
    );

    expect(match.matchScore).toBeLessThan(35);
    expect(match.matchingSkills).toEqual([]);
    expect(match.missingSkills).toEqual(
      expect.arrayContaining(["Java", "Spring Boot", "Kubernetes", "Terraform", "PostgreSQL", "AWS"])
    );
    expect(match.cosineSimilarity).toBeLessThan(0.2);

    const analysisWithBadJd = runRuleBasedAnalysis(
      { extractedText: RESUME_FRONTEND_ONLY, parsedData },
      { jobDescription: javaCloudJd }
    );
    expect(analysisWithBadJd.scoreBreakdown.keywordRelevance).toBeLessThanOrEqual(5);
  });

  it("Hybrid Gemini Validation prevents inflated 100/100 scores and strips hallucinated AI skills", async () => {
    process.env.GEMINI_API_KEY = "fake-valid-looking-key-for-hybrid-test";

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    scoreBreakdown: {
                      skillsRelevance: 25,
                      projectsAndExperience: 25,
                      educationAndQualifications: 10,
                      structureAndCompleteness: 15,
                      keywordRelevance: 15,
                      readabilityAndLanguage: 10,
                    },
                    skillAnalysis: {
                      technicalSkills: ["React", "HallucinatedQuantumJS"],
                      softSkills: ["Communication"],
                      missingRecommendedSkills: ["Docker", "TypeScript"],
                    },
                    skillGapRoadmap: [],
                    atsSuggestions: {
                      atsCompatibility: { rating: "High", summary: "Inflated AI summary" },
                      educationSummary: "CS degree",
                      experienceSummary: "None",
                      projectQualityAssessment: "Basic",
                      missingSections: [],
                      weakPoints: ["No internship experience"],
                      grammarSuggestions: [],
                      formattingRecommendations: [],
                      actionableSuggestions: ["Add metrics"],
                    },
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const fresherParsed = parseResumeText(RESUME_FRESHER_BASIC);
    const hybridResult = await analyzeResumeWithAI({
      extractedText: RESUME_FRESHER_BASIC,
      parsedData: fresherParsed,
    });

    expect(hybridResult.analysisSource).toBe("gemini-hybrid");
    expect(hybridResult.overallScore).toBeLessThan(75);
    expect(hybridResult.skillAnalysis.technicalSkills).not.toContain("HallucinatedQuantumJS");
    expect(hybridResult.nlpPipelineStatus.geminiContextualEval.active).toBe(true);
    expect(hybridResult.nlpPipelineStatus.spacyNer.active).toBe(true);
    expect(hybridResult.nlpPipelineStatus.nltkPreprocessing.active).toBe(true);
    delete process.env.GEMINI_API_KEY;
  });
});
