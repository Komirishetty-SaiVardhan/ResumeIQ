import { Resume } from "../models/Resume.js";
import { Analysis } from "../models/Analysis.js";
import {
  RESUME_SCORING_RUBRIC,
  JOB_MATCH_WEIGHTS,
  SCORE_DISCLAIMER,
  JOB_MATCH_DISCLAIMER,
} from "../config/scoringConfig.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateSchema } from "../utils/validate.js";
import { analyzeResumeSchema, jobMatchSchema } from "../validators/analysisValidator.js";
import { analyzeResumeWithAI } from "../services/geminiAnalysisService.js";
import { evaluateJobMatch } from "../services/jobMatchService.js";
import {
  executeNlpPipeline,
  probeGeminiConnection,
  formatEngineDiagnostics,
} from "../services/pythonNlpService.js";
import { extractCanonicalSkills } from "../config/skillsCatalog.js";
import { logger } from "../utils/logger.js";

/**
 * POST /api/analyses/analyze
 * Runs AI / rule-based resume analysis on an owned resume and stores the result.
 */
export const analyzeResume = asyncHandler(async (req, res) => {
  const { resumeId, jobTitle, jobDescription } = validateSchema(analyzeResumeSchema, req.body);

  const resume = await Resume.findOne({
    _id: resumeId,
    userId: req.user._id,
  });

  if (!resume) {
    throw new AppError("Resume not found.", 404, "NOT_FOUND");
  }

  const resumeSkillsStr = (
    resume.parsedData?.technicalSkills?.length > 0
      ? resume.parsedData.technicalSkills
      : extractCanonicalSkills(resume.extractedText)
  ).join(" ");
  const jdSkillsStr = jobDescription ? extractCanonicalSkills(jobDescription).join(" ") : "";

  const nlpOutput = await executeNlpPipeline({
    mode: "analyze",
    resumeText: resume.extractedText,
    jobDescription: jobDescription || "",
    resumeSkills: resumeSkillsStr,
    jdSkills: jdSkillsStr,
  });

  const analysisResult = await analyzeResumeWithAI(resume, {
    jobTitle,
    jobDescription,
    nlpOutput,
  });
  const jobMatchResults = [];

  if (jobDescription && jobDescription.length >= 30) {
    jobMatchResults.push(
      evaluateJobMatch(resume, {
        jobTitle: jobTitle || "Target Role",
        jobDescription,
        nlpOutput,
      })
    );
  }

  const analysis = await Analysis.create({
    userId: req.user._id,
    resumeId: resume._id,
    ...analysisResult,
    ...(jobMatchResults.length > 0 ? { jobMatchResults } : {}),
  });

  await analysis.populate("resumeId", "originalFilename fileType fileSizeBytes parsedData createdAt");

  logger.info("Resume analysis created", {
    userId: req.user.id,
    resumeId: resume._id.toString(),
    analysisId: analysis._id.toString(),
    overallScore: analysis.overallScore,
    analysisSource: analysis.analysisSource,
  });

  res.status(201).json({
    success: true,
    data: {
      analysis,
      rubric: RESUME_SCORING_RUBRIC,
      disclaimer: SCORE_DISCLAIMER,
    },
  });
});

/**
 * GET /api/analyses
 * Lists all analyses belonging to the authenticated user.
 */
export const listAnalyses = asyncHandler(async (req, res) => {
  const analyses = await Analysis.find({ userId: req.user._id })
    .populate("resumeId", "originalFilename fileType fileSizeBytes createdAt")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      analyses,
      rubric: RESUME_SCORING_RUBRIC,
      disclaimer: SCORE_DISCLAIMER,
    },
  });
});

/**
 * GET /api/analyses/:id
 * Fetches a single analysis with resume summary details.
 */
export const getAnalysisById = asyncHandler(async (req, res) => {
  const analysis = await Analysis.findOne({
    _id: req.params.id,
    userId: req.user._id,
  })
    .populate("resumeId", "originalFilename fileType fileSizeBytes parsedData createdAt")
    .lean();

  if (!analysis) {
    throw new AppError("Analysis not found.", 404, "NOT_FOUND");
  }

  res.status(200).json({
    success: true,
    data: {
      analysis,
      rubric: RESUME_SCORING_RUBRIC,
      weights: JOB_MATCH_WEIGHTS,
      disclaimers: {
        score: SCORE_DISCLAIMER,
        jobMatch: JOB_MATCH_DISCLAIMER,
      },
    },
  });
});

/**
 * DELETE /api/analyses/:id
 */
export const deleteAnalysis = asyncHandler(async (req, res) => {
  const analysis = await Analysis.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!analysis) {
    throw new AppError("Analysis not found.", 404, "NOT_FOUND");
  }

  res.status(200).json({
    success: true,
    data: {
      deletedId: analysis._id.toString(),
    },
  });
});

/**
 * POST /api/analyses/:id/job-match
 * Compares the analyzed resume against a job description and stores the match result.
 */
export const matchJobDescription = asyncHandler(async (req, res) => {
  const { jobTitle, jobDescription } = validateSchema(jobMatchSchema, req.body);

  const analysis = await Analysis.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!analysis) {
    throw new AppError("Analysis not found.", 404, "NOT_FOUND");
  }

  const resume = await Resume.findOne({
    _id: analysis.resumeId,
    userId: req.user._id,
  });

  if (!resume) {
    throw new AppError("Linked resume not found.", 404, "NOT_FOUND");
  }

  const resumeSkillsStr = (
    resume.parsedData?.technicalSkills?.length > 0
      ? resume.parsedData.technicalSkills
      : extractCanonicalSkills(resume.extractedText)
  ).join(" ");
  const jdSkillsStr = extractCanonicalSkills(jobDescription).join(" ");

  const nlpOutput = await executeNlpPipeline({
    mode: "analyze",
    resumeText: resume.extractedText,
    jobDescription,
    resumeSkills: resumeSkillsStr,
    jdSkills: jdSkillsStr,
  });

  const jobMatch = evaluateJobMatch(resume, { jobTitle, jobDescription, nlpOutput });

  analysis.jobMatchResults.unshift(jobMatch);
  if (analysis.jobMatchResults.length > 20) {
    analysis.jobMatchResults = analysis.jobMatchResults.slice(0, 20);
  }
  await analysis.save();

  const savedMatch = analysis.jobMatchResults[0];

  logger.info("Job description match computed", {
    userId: req.user.id,
    analysisId: analysis._id.toString(),
    matchScore: savedMatch.matchScore,
  });

  res.status(200).json({
    success: true,
    data: {
      jobMatch: savedMatch,
      analysis,
      weights: JOB_MATCH_WEIGHTS,
      disclaimer: JOB_MATCH_DISCLAIMER,
    },
  });
});

/**
 * GET /api/analyses/engine-status
 * Runs live runtime probes for Python NLP components, PDF extraction, and Gemini connectivity.
 */
export const getNlpEngineStatus = asyncHandler(async (req, res) => {
  const [nlpProbe, geminiProbe, latestResume] = await Promise.all([
    executeNlpPipeline({ mode: "probe" }),
    probeGeminiConnection(),
    Resume.findOne({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select("originalFilename fileType extractionStatus extractionEngine extractedText createdAt")
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: formatEngineDiagnostics({ nlpProbe, geminiProbe, latestResume }),
  });
});
