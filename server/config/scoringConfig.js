/**
 * Configurable 100-point Resume Quality Scoring Rubric.
 * Used as an internal estimated quality framework (not an official ATS score).
 */
export const RESUME_SCORING_RUBRIC = {
  skillsRelevance: {
    label: "Skills Relevance",
    maxPoints: 25,
  },
  projectsAndExperience: {
    label: "Projects & Experience",
    maxPoints: 25,
  },
  educationAndQualifications: {
    label: "Education & Qualifications",
    maxPoints: 10,
  },
  structureAndCompleteness: {
    label: "Resume Structure & Completeness",
    maxPoints: 15,
  },
  keywordRelevance: {
    label: "Keyword Relevance",
    maxPoints: 15,
  },
  readabilityAndLanguage: {
    label: "Readability & Language",
    maxPoints: 10,
  },
};

/**
 * Configurable weights for Job Description Matching (must sum to 1.0).
 */
export const JOB_MATCH_WEIGHTS = {
  technicalSkills: 0.6,
  keywords: 0.3,
  projectRelevance: 0.1,
};

export const SCORE_DISCLAIMER =
  "This is an estimated internal resume-quality score based on structured heuristics and AI evaluation. ATS scores are estimates only and vary widely across recruitment systems (e.g., Greenhouse, Lever, Workday, Taleo).";

export const JOB_MATCH_DISCLAIMER =
  "This match score estimates alignment between your resume text and the job description. It does not represent an actual company hiring decision.";
