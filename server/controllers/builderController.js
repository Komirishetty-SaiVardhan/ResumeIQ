import { ResumeDraft } from "../models/ResumeDraft.js";
import { Resume } from "../models/Resume.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateSchema } from "../utils/validate.js";
import {
  resumeDraftSchema,
  enhanceBulletSchema,
  generateSummarySchema,
  evaluateDraftSchema,
  buildFromDetailsSchema,
} from "../validators/builderValidator.js";
import {
  enhanceResumeBullet,
  generateResumeSummary,
} from "../services/bulletEnhancerService.js";
import { synthesizeDraftFromExtraDetails } from "../services/draftSynthesizerService.js";
import { runRuleBasedAnalysis } from "../services/ruleBasedAnalyzerService.js";
import { evaluateJobMatch } from "../services/jobMatchService.js";
import { executeNlpPipeline } from "../services/pythonNlpService.js";
import { extractCanonicalSkills } from "../config/skillsCatalog.js";
import { logger } from "../utils/logger.js";

function serializeDraftToResumeObject(draft) {
  const c = draft.contact || {};
  const lines = [];
  if (c.fullName) lines.push(c.fullName);
  if (c.headline) lines.push(c.headline);
  lines.push(
    [c.email, c.phone, c.location, c.github, c.linkedin, c.portfolio].filter(Boolean).join(" | ")
  );

  if (draft.summary) {
    lines.push("", "Summary", draft.summary);
  }
  if (draft.skills?.length > 0) {
    lines.push("", "Technical Skills", draft.skills.join(", "));
  }
  if (draft.experience?.length > 0) {
    lines.push("", "Experience");
    draft.experience.forEach((exp) => {
      if (exp.role || exp.company) {
        lines.push(`${exp.role} - ${exp.company} (${exp.duration})`.trim());
      }
      (exp.bullets || []).filter(Boolean).forEach((b) => lines.push(`- ${b}`));
    });
  }
  if (draft.projects?.length > 0) {
    lines.push("", "Projects");
    draft.projects.forEach((proj) => {
      if (proj.name) {
        lines.push(`${proj.name}${proj.techStack ? ` | ${proj.techStack}` : ""}`);
      }
      (proj.bullets || []).filter(Boolean).forEach((b) => lines.push(`- ${b}`));
    });
  }
  if (draft.education?.length > 0) {
    lines.push("", "Education");
    draft.education.forEach((ed) => {
      if (ed.degree || ed.institution) {
        lines.push(`${ed.degree}, ${ed.institution} ${ed.duration} ${ed.grade}`.trim());
      }
    });
  }
  if (draft.certifications?.length > 0) {
    lines.push("", "Certifications", ...draft.certifications.filter(Boolean));
  }
  if (draft.achievements?.length > 0) {
    lines.push("", "Achievements", ...draft.achievements.filter(Boolean));
  }
  if (draft.coursework?.length > 0) {
    lines.push("", "Relevant Coursework", draft.coursework.filter(Boolean).join(", "));
  }
  if (draft.leadership?.length > 0) {
    lines.push("", "Leadership & Extracurriculars");
    draft.leadership.forEach((l) => {
      if (l.role || l.description) {
        lines.push(`${l.role} ${l.organization} ${l.description}`.trim());
      }
    });
  }
  if (draft.languages?.length > 0) {
    lines.push("", "Languages", draft.languages.filter(Boolean).join(", "));
  }
  if (draft.customSections?.length > 0) {
    draft.customSections.forEach((sec) => {
      if (sec.heading && sec.items?.length > 0) {
        lines.push("", sec.heading, ...sec.items.filter(Boolean));
      }
    });
  }

  return {
    extractedText: lines.filter((l) => l !== undefined).join("\n"),
    parsedData: {
      fullName: c.fullName || null,
      email: c.email || null,
      phone: c.phone || null,
      technicalSkills: draft.skills || [],
      education: (draft.education || [])
        .filter((e) => e.degree || e.institution)
        .map((e) => `${e.degree} ${e.institution} ${e.grade}`.trim()),
      workExperience: (draft.experience || []).flatMap((e) =>
        [e.role ? `${e.role} ${e.company}` : "", ...(e.bullets || [])].filter(Boolean)
      ),
      internships: (draft.experience || [])
        .filter((e) => /intern/i.test(e.role || ""))
        .map((e) => `${e.role} ${e.company}`.trim()),
      projects: (draft.projects || []).flatMap((p) =>
        [p.name ? `${p.name} ${p.techStack}` : "", ...(p.bullets || [])].filter(Boolean)
      ),
      certifications: (draft.certifications || []).filter(Boolean),
      achievements: (draft.achievements || []).filter(Boolean),
    },
  };
}

/**
 * GET /api/builder/drafts
 */
export const listDrafts = asyncHandler(async (req, res) => {
  const drafts = await ResumeDraft.find({ userId: req.user._id })
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: { drafts },
  });
});

/**
 * POST /api/builder/drafts
 */
export const createDraft = asyncHandler(async (req, res) => {
  const payload = validateSchema(resumeDraftSchema, req.body);

  const draft = await ResumeDraft.create({
    userId: req.user._id,
    ...payload,
  });

  logger.info("Resume draft created", {
    userId: req.user.id,
    draftId: draft._id.toString(),
    template: draft.template,
  });

  res.status(201).json({
    success: true,
    data: { draft },
  });
});

/**
 * GET /api/builder/drafts/:id
 */
export const getDraftById = asyncHandler(async (req, res) => {
  const draft = await ResumeDraft.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).lean();

  if (!draft) {
    throw new AppError("Resume draft not found.", 404, "NOT_FOUND");
  }

  res.status(200).json({
    success: true,
    data: { draft },
  });
});

/**
 * PUT /api/builder/drafts/:id
 */
export const updateDraft = asyncHandler(async (req, res) => {
  const payload = validateSchema(resumeDraftSchema, req.body);

  const draft = await ResumeDraft.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: payload },
    { new: true, runValidators: true }
  );

  if (!draft) {
    throw new AppError("Resume draft not found.", 404, "NOT_FOUND");
  }

  res.status(200).json({
    success: true,
    data: { draft },
  });
});

/**
 * DELETE /api/builder/drafts/:id
 */
export const deleteDraft = asyncHandler(async (req, res) => {
  const draft = await ResumeDraft.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!draft) {
    throw new AppError("Resume draft not found.", 404, "NOT_FOUND");
  }

  res.status(200).json({
    success: true,
    data: { deletedId: draft._id.toString() },
  });
});

/**
 * POST /api/builder/enhance-bullet
 */
export const enhanceBullet = asyncHandler(async (req, res) => {
  const { bullet, role } = validateSchema(enhanceBulletSchema, req.body);
  const result = await enhanceResumeBullet({ bullet, role });

  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * POST /api/builder/generate-summary
 */
export const generateSummary = asyncHandler(async (req, res) => {
  const payload = validateSchema(generateSummarySchema, req.body);
  const result = await generateResumeSummary(payload);

  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * POST /api/builder/evaluate
 * Evaluates an in-progress builder draft using the exact backend ATS scoring + optional JD matcher.
 */
export const evaluateDraft = asyncHandler(async (req, res) => {
  const { draft, jobTitle, jobDescription } = validateSchema(evaluateDraftSchema, req.body);
  const virtualResume = serializeDraftToResumeObject(draft);

  const resumeSkillsStr = (virtualResume.parsedData?.technicalSkills || []).join(" ");
  const jdSkillsStr = jobDescription ? extractCanonicalSkills(jobDescription).join(" ") : "";

  const nlpOutput = await executeNlpPipeline({
    mode: "analyze",
    resumeText: virtualResume.extractedText,
    jobDescription: jobDescription || "",
    resumeSkills: resumeSkillsStr,
    jdSkills: jdSkillsStr,
  });

  const analysis = runRuleBasedAnalysis(virtualResume, {
    jobTitle,
    jobDescription,
    nlpOutput,
  });

  let jobMatch = null;
  if (jobDescription && jobDescription.length >= 30) {
    jobMatch = evaluateJobMatch(virtualResume, {
      jobTitle: jobTitle || "Target Role",
      jobDescription,
      nlpOutput,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      analysis,
      jobMatch,
    },
  });
});

/**
 * POST /api/builder/build-from-details
 * Generates a structured resume draft from extra user details (and optional uploaded resume).
 */
export const buildDraftFromDetails = asyncHandler(async (req, res) => {
  const payload = validateSchema(buildFromDetailsSchema, req.body);

  let baseResume = null;
  if (payload.resumeId) {
    baseResume = await Resume.findOne({
      _id: payload.resumeId,
      userId: req.user._id,
    }).lean();

    if (!baseResume) {
      throw new AppError("Selected uploaded resume was not found.", 404, "NOT_FOUND");
    }
  }

  const result = await synthesizeDraftFromExtraDetails({
    baseResume,
    ...payload,
    user: req.user,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});
