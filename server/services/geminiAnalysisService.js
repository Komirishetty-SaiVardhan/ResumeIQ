import { z } from "zod";
import {
  env,
  buildGeminiGenerationConfig,
  extractGeminiResponseText,
  parseGeminiJson,
} from "../config/env.js";
import { RESUME_SCORING_RUBRIC } from "../config/scoringConfig.js";
import { buildSkillGapRoadmap } from "../config/skillsCatalog.js";
import { logger } from "../utils/logger.js";
import { runRuleBasedAnalysis } from "./ruleBasedAnalyzerService.js";
import { executeNlpPipeline } from "./pythonNlpService.js";
import { evaluateJobMatch } from "./jobMatchService.js";
import { extractCanonicalSkills } from "../config/skillsCatalog.js";

const skillGapItemSchema = z.object({
  skill: z.string(),
  priority: z.enum(["High", "Medium", "Low"]).default("Medium"),
  reason: z.string().default(""),
  learningTopics: z.array(z.string()).default([]),
  actionStep: z.string().default(""),
});

const geminiOutputSchema = z.object({
  scoreBreakdown: z.object({
    skillsRelevance: z.number(),
    projectsAndExperience: z.number(),
    educationAndQualifications: z.number(),
    structureAndCompleteness: z.number(),
    keywordRelevance: z.number(),
    readabilityAndLanguage: z.number(),
  }),
  skillAnalysis: z.object({
    technicalSkills: z.array(z.string()).default([]),
    softSkills: z.array(z.string()).default([]),
    missingRecommendedSkills: z.array(z.string()).default([]),
  }),
  skillGapRoadmap: z.array(skillGapItemSchema).default([]),
  bulletSuggestions: z.array(z.string()).default([]),
  atsSuggestions: z.object({
    atsCompatibility: z.object({
      rating: z.enum(["High", "Moderate", "Low"]),
      summary: z.string(),
    }),
    educationSummary: z.string().default(""),
    experienceSummary: z.string().default(""),
    projectQualityAssessment: z.string().default(""),
    missingSections: z.array(z.string()).default([]),
    weakPoints: z.array(z.string()).default([]),
    grammarSuggestions: z.array(z.string()).default([]),
    formattingRecommendations: z.array(z.string()).default([]),
    actionableSuggestions: z.array(z.string()).default([]),
  }),
});

function clampScore(val, max) {
  return Math.max(0, Math.min(max, Math.round(Number(val) || 0)));
}

/**
 * Anchors AI category scores against measurable heuristic scores (60% measured, 40% AI)
 * and prevents AI score inflation or hallucination.
 */
function blendAndAnchorScore(measured, aiRaw, maxPoints) {
  const aiClamped = clampScore(aiRaw, maxPoints);
  const blended = Math.round(measured * 0.6 + aiClamped * 0.4);
  const lowerBound = Math.max(0, measured - 3);
  const upperBound = Math.min(maxPoints, measured + 4);
  return Math.max(lowerBound, Math.min(upperBound, blended));
}

function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY || env.geminiApiKey;
  return Boolean(key && key.trim().length > 10 && !key.includes("your_gemini_api_key"));
}

function buildAnalysisPrompt(resume, measured, jobDescription = "", jobMatch = null) {
  const truncatedText = (resume.extractedText || "").slice(0, 14000);
  return `You are an expert technical recruiter and resume quality evaluator.
Evaluate the following resume text strictly according to this 100-point rubric:
- skillsRelevance: integer 0 to ${RESUME_SCORING_RUBRIC.skillsRelevance.maxPoints}
- projectsAndExperience: integer 0 to ${RESUME_SCORING_RUBRIC.projectsAndExperience.maxPoints}
- educationAndQualifications: integer 0 to ${RESUME_SCORING_RUBRIC.educationAndQualifications.maxPoints}
- structureAndCompleteness: integer 0 to ${RESUME_SCORING_RUBRIC.structureAndCompleteness.maxPoints}
- keywordRelevance: integer 0 to ${RESUME_SCORING_RUBRIC.keywordRelevance.maxPoints}
- readabilityAndLanguage: integer 0 to ${RESUME_SCORING_RUBRIC.readabilityAndLanguage.maxPoints}

Measured NLP & rubric diagnostics (do not fabricate skills or experience absent from text):
- Detected skills in text: ${measured.skillAnalysis.technicalSkills.join(", ") || "None"}
- Missing recommended skills: ${measured.skillAnalysis.missingRecommendedSkills.join(", ") || "None"}
- TF-IDF Engine: ${measured.tfidfMetrics?.engine || "Node.js"}
- TF-IDF Cosine Similarity: ${Math.round((measured.tfidfMetrics?.cosineSimilarity || 0) * 100)}%
- Skills Cosine Similarity: ${Math.round((measured.tfidfMetrics?.skillsCosineSimilarity || 0) * 100)}%
- Top TF-IDF Resume Terms: ${(measured.tfidfMetrics?.topResumeTerms || []).join(", ") || "None"}
- Top TF-IDF JD Terms: ${(measured.tfidfMetrics?.topJdTerms || []).join(", ") || "None"}
- Shared TF-IDF Terms: ${(measured.tfidfMetrics?.topMatchedTerms || []).join(", ") || "None"}
- Missing TF-IDF JD Terms: ${(measured.tfidfMetrics?.missingJdTerms || []).join(", ") || "None"}
- spaCy Organizations: ${(measured.nlpDetails?.spacyOrganizations || []).join(", ") || "None detected"}
- spaCy Dates: ${(measured.nlpDetails?.spacyDates || []).join(", ") || "None detected"}
- spaCy Locations: ${(measured.nlpDetails?.spacyLocations || []).join(", ") || "None detected"}
- NLTK Preprocessed Token Count: ${measured.nlpDetails?.nltkTokenCount || 0} (unique: ${measured.nlpDetails?.nltkUniqueTokens || 0})
- Semantic Similarity: ${measured.nlpDetails?.semanticSimilarity ?? "inactive (fallback: tf-idf)"}
${jobMatch ? `- Job Match Result (${jobMatch.jobTitle}): ${jobMatch.matchScore}% match | Matching Skills: ${jobMatch.matchingSkills.join(", ") || "None"} | Missing JD Skills: ${jobMatch.missingSkills.join(", ") || "None"}` : ""}
${jobDescription ? `- Target Job Description provided (${jobDescription.slice(0, 600)})` : ""}

Return ONLY valid JSON matching this exact structure:
{
  "scoreBreakdown": {
    "skillsRelevance": number,
    "projectsAndExperience": number,
    "educationAndQualifications": number,
    "structureAndCompleteness": number,
    "keywordRelevance": number,
    "readabilityAndLanguage": number
  },
  "skillAnalysis": {
    "technicalSkills": ["string"],
    "softSkills": ["string"],
    "missingRecommendedSkills": ["string"]
  },
  "skillGapRoadmap": [
    {
      "skill": "string",
      "priority": "High" | "Medium" | "Low",
      "reason": "string",
      "learningTopics": ["string"],
      "actionStep": "string"
    }
  ],
  "bulletSuggestions": ["string"],
  "atsSuggestions": {
    "atsCompatibility": {
      "rating": "High" | "Moderate" | "Low",
      "summary": "string"
    },
    "educationSummary": "string",
    "experienceSummary": "string",
    "projectQualityAssessment": "string",
    "missingSections": ["string"],
    "weakPoints": ["string"],
    "grammarSuggestions": ["string"],
    "formattingRecommendations": ["string"],
    "actionableSuggestions": ["string"]
  }
}

Be realistic and strict. Only list technical skills that actually appear in the resume text. Do not award 100/100 unless genuinely justified by extraordinary quantified engineering depth across every category.

RESUME TEXT:
"""
${truncatedText}
"""`;
}

/**
 * Runs measurable deterministic evaluation first, then enriches and blends with Google Gemini
 * when configured, strictly verifying skills and anchoring scores against measurable evidence.
 */
export async function analyzeResumeWithAI(resume, options = {}) {
  const resumeSkillsStr = (
    resume?.parsedData?.technicalSkills?.length > 0
      ? resume.parsedData.technicalSkills
      : extractCanonicalSkills(resume?.extractedText || "")
  ).join(" ");
  const jdSkillsStr = options?.jobDescription
    ? extractCanonicalSkills(options.jobDescription).join(" ")
    : "";

  const nlpOutput =
    options.nlpOutput ||
    (await executeNlpPipeline({
      mode: "analyze",
      resumeText: resume?.extractedText || "",
      jobDescription: options?.jobDescription || "",
      resumeSkills: resumeSkillsStr,
      jdSkills: jdSkillsStr,
    }));

  const measured = runRuleBasedAnalysis(resume, { ...options, nlpOutput });
  const jobMatchSummary =
    options?.jobDescription && options.jobDescription.length >= 30
      ? evaluateJobMatch(resume, {
          jobTitle: options.jobTitle || "Target Role",
          jobDescription: options.jobDescription,
          nlpOutput,
        })
      : null;

  if (!isGeminiConfigured() || measured.overallScore === 0) {
    return measured;
  }

  const apiKey = (process.env.GEMINI_API_KEY || env.geminiApiKey || "").trim();
  const model = process.env.GEMINI_MODEL || env.geminiModel || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: buildAnalysisPrompt(resume, measured, options.jobDescription, jobMatchSummary) }],
          },
        ],
        generationConfig: buildGeminiGenerationConfig(model, 0.2),
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API responded with status ${response.status}`);
    }

    const payload = await response.json();
    const rawText = extractGeminiResponseText(payload);
    if (!rawText) {
      throw new Error("Gemini API returned empty content");
    }

    const parsed = geminiOutputSchema.parse(parseGeminiJson(rawText));

    // Anchor AI scores against measurable evidence so AI never fabricates 100/100
    const scoreBreakdown = {
      skillsRelevance: blendAndAnchorScore(
        measured.scoreBreakdown.skillsRelevance,
        parsed.scoreBreakdown.skillsRelevance,
        RESUME_SCORING_RUBRIC.skillsRelevance.maxPoints
      ),
      projectsAndExperience: blendAndAnchorScore(
        measured.scoreBreakdown.projectsAndExperience,
        parsed.scoreBreakdown.projectsAndExperience,
        RESUME_SCORING_RUBRIC.projectsAndExperience.maxPoints
      ),
      educationAndQualifications: blendAndAnchorScore(
        measured.scoreBreakdown.educationAndQualifications,
        parsed.scoreBreakdown.educationAndQualifications,
        RESUME_SCORING_RUBRIC.educationAndQualifications.maxPoints
      ),
      structureAndCompleteness: blendAndAnchorScore(
        measured.scoreBreakdown.structureAndCompleteness,
        parsed.scoreBreakdown.structureAndCompleteness,
        RESUME_SCORING_RUBRIC.structureAndCompleteness.maxPoints
      ),
      keywordRelevance: blendAndAnchorScore(
        measured.scoreBreakdown.keywordRelevance,
        parsed.scoreBreakdown.keywordRelevance,
        RESUME_SCORING_RUBRIC.keywordRelevance.maxPoints
      ),
      readabilityAndLanguage: blendAndAnchorScore(
        measured.scoreBreakdown.readabilityAndLanguage,
        parsed.scoreBreakdown.readabilityAndLanguage,
        RESUME_SCORING_RUBRIC.readabilityAndLanguage.maxPoints
      ),
    };

    const overallScore = Object.values(scoreBreakdown).reduce((sum, val) => sum + val, 0);

    // Prevent hallucinated skills: keep only verified text skills
    const resumeLower = (resume.extractedText || "").toLowerCase();
    const verifiedAiSkills = (parsed.skillAnalysis.technicalSkills || []).filter((s) =>
      resumeLower.includes(s.toLowerCase())
    );
    const mergedTechnicalSkills = Array.from(
      new Set([...measured.skillAnalysis.technicalSkills, ...verifiedAiSkills])
    );

    const missingRecommendedSkills =
      parsed.skillAnalysis.missingRecommendedSkills?.length > 0
        ? parsed.skillAnalysis.missingRecommendedSkills.filter(
            (s) => !mergedTechnicalSkills.some((t) => t.toLowerCase() === s.toLowerCase())
          )
        : measured.skillAnalysis.missingRecommendedSkills;

    const skillGapRoadmap =
      parsed.skillGapRoadmap?.length > 0
        ? parsed.skillGapRoadmap
        : buildSkillGapRoadmap(missingRecommendedSkills);

    return {
      overallScore,
      scoreBreakdown,
      scoreExplanations: measured.scoreExplanations,
      scoreDeductions: measured.scoreDeductions,
      bulletSuggestions:
        parsed.bulletSuggestions?.length > 0
          ? parsed.bulletSuggestions
          : measured.bulletSuggestions,
      nlpPipelineStatus: {
        ...measured.nlpPipelineStatus,
        geminiContextualEval: {
          active: true,
          engine: model,
        },
      },
      tfidfMetrics: measured.tfidfMetrics,
      nlpDetails: measured.nlpDetails,
      skillAnalysis: {
        technicalSkills: mergedTechnicalSkills,
        softSkills: Array.from(
          new Set([...measured.skillAnalysis.softSkills, ...(parsed.skillAnalysis.softSkills || [])])
        ),
        missingRecommendedSkills,
      },
      skillGapRoadmap,
      atsSuggestions: {
        ...parsed.atsSuggestions,
        missingSections: Array.from(
          new Set([
            ...(measured.atsSuggestions.missingSections || []),
            ...(parsed.atsSuggestions.missingSections || []),
          ])
        ),
      },
      analysisSource: "gemini-hybrid",
    };
  } catch (error) {
    logger.warn("Gemini analysis failed or timed out; falling back to rule-based engine", {
      reason: error.message,
    });
    return measured;
  } finally {
    clearTimeout(timeout);
  }
}
