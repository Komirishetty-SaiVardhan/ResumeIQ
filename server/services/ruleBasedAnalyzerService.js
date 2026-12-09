import { RESUME_SCORING_RUBRIC } from "../config/scoringConfig.js";
import {
  ACTION_VERBS,
  CORE_ENGINEERING_RECOMMENDATIONS,
  buildSkillGapRoadmap,
  countCoveredSkillDomains,
  extractCanonicalSkills,
  extractSoftSkills,
} from "../config/skillsCatalog.js";
import {
  computeBaselineTfIdfRelevance,
  computeTfIdfCosineSimilarity,
  getNlpPipelineStatus,
} from "./nlpMetricsService.js";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function countPatternMatches(text, regex) {
  const matches = text.match(regex);
  return matches ? matches.length : 0;
}

/**
 * Extracts quantified impact metrics while ignoring academic grades (CGPA, 10th/12th %, years).
 */
function countImpactMetrics(lines) {
  const nonAcademicText = lines
    .filter(
      (line) =>
        !/\b(cgpa|gpa|sgpa|class\s*(x|xii|10|12)|10th|12th|hsc|ssc|matric|intermediate|percentage|aggregate|marks|b\.?tech|b\.?e|bachelor|master)\b/i.test(
          line
        )
    )
    .join("\n");

  return countPatternMatches(
    nonAcademicText,
    /\b\d+(?:\.\d+)?%|\$\d+[kKmMbB]?|\b\d{2,}\+|\b\d+x\b|\b\d+\s*(?:ms|sec|seconds|users|requests|rps|clients|concurrent)\b/gi
  );
}

/**
 * Deterministic, evidence-based Resume Analyzer aligned with RESUME_SCORING_RUBRIC (100 points).
 * Evaluates all 6 rubric categories independently with zero hardcoded or inflated scores.
 */
export function runRuleBasedAnalysis(resume, options = {}) {
  const text = (resume?.extractedText || "").trim();
  const parsed = resume?.parsedData || {};
  const jobDescription = (options?.jobDescription || "").trim();
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Scenario A guard: empty or invalid resume content
  if (wordCount < 15) {
    return {
      overallScore: 0,
      scoreBreakdown: {
        skillsRelevance: 0,
        projectsAndExperience: 0,
        educationAndQualifications: 0,
        structureAndCompleteness: 0,
        keywordRelevance: 0,
        readabilityAndLanguage: 0,
      },
      scoreExplanations: {
        skillsRelevance: "Insufficient readable text to detect technical or soft skills.",
        projectsAndExperience: "No readable project or work experience entries found.",
        educationAndQualifications: "No education credentials detected.",
        structureAndCompleteness: `Resume contains only ${wordCount} word(s); minimum readable structure is missing.`,
        keywordRelevance: "TF-IDF keyword analysis could not match meaningful terms.",
        readabilityAndLanguage: "Insufficient text to evaluate bullet structure or action verbs.",
      },
      nlpPipelineStatus: getNlpPipelineStatus({ geminiActive: false }),
      tfidfMetrics: {
        cosineSimilarity: 0,
        topMatchedTerms: [],
        evaluatedAgainst: jobDescription ? "job-description" : "engineering-baseline",
      },
      skillAnalysis: {
        technicalSkills: [],
        softSkills: [],
        missingRecommendedSkills: CORE_ENGINEERING_RECOMMENDATIONS.slice(0, 6),
      },
      skillGapRoadmap: buildSkillGapRoadmap(CORE_ENGINEERING_RECOMMENDATIONS.slice(0, 6)),
      atsSuggestions: {
        atsCompatibility: {
          rating: "Low",
          summary: "Resume text is empty or unreadable (for example, an image-only scan or blank file).",
        },
        educationSummary: "No readable Education section found.",
        experienceSummary: "No readable Experience section found.",
        projectQualityAssessment: "No readable Projects section found.",
        missingSections: [
          "Contact Header",
          "Professional Summary",
          "Technical Skills",
          "Projects",
          "Work Experience / Internships",
          "Education",
        ],
        weakPoints: [
          "Uploaded resume contains fewer than 15 readable words.",
          "ATS parsers cannot extract structured sections from blank or image-only files.",
        ],
        grammarSuggestions: ["Upload a text-based PDF or DOCX containing complete sentences and bullet points."],
        formattingRecommendations: ["Export your resume as a text-selectable PDF or DOCX rather than a scanned image."],
        actionableSuggestions: [
          "Re-export your resume using standard selectable text or build a clean version in ResumeIQ Builder.",
        ],
      },
      analysisSource: "rule-based",
    };
  }

  // Always verify detected skills directly against extracted text + parsed skills
  const detectedFromText = extractCanonicalSkills(text);
  const technicalSkills = Array.from(
    new Set([...detectedFromText, ...(parsed.technicalSkills || []).filter((s) => lower.includes(s.toLowerCase()))])
  );
  const softSkills = extractSoftSkills(text);

  // Target JD skills if a JD was supplied
  const jdSkills = jobDescription ? extractCanonicalSkills(jobDescription) : [];
  const resumeSkillsLower = new Set(technicalSkills.map((s) => s.toLowerCase()));
  const existingSkillLower = new Set(technicalSkills.map((s) => s.toLowerCase()));

  const missingRecommendedSkills = (
    jdSkills.length > 0
      ? jdSkills.filter((s) => !resumeSkillsLower.has(s.toLowerCase()))
      : CORE_ENGINEERING_RECOMMENDATIONS.filter((rec) => !existingSkillLower.has(rec.toLowerCase()))
  ).slice(0, 8);

  // -------------------------------------------------------------------------
  // 1. Skills Relevance (max 25)
  // -------------------------------------------------------------------------
  const skillCount = technicalSkills.length;
  const domainCount = countCoveredSkillDomains(technicalSkills); // 0..5
  const evidenceText = [
    ...(parsed.projects || []),
    ...(parsed.workExperience || []),
    ...(parsed.internships || []),
  ]
    .join(" ")
    .toLowerCase();
  const contextualizedSkills = technicalSkills.filter((s) =>
    evidenceText.includes(s.toLowerCase())
  ).length;

  let skillsScore = Math.min(12, skillCount * 1.15); // 11+ skills -> 12
  skillsScore += Math.min(5, domainCount); // up to 5 domains -> 5
  skillsScore += Math.min(4, contextualizedSkills * 0.8); // skills backed by project/exp -> 4
  if (softSkills.length >= 2) skillsScore += 2;
  else if (softSkills.length === 1) skillsScore += 1;
  if (/\bskills?\b/i.test(text)) skillsScore += 1;

  // Missing core skills or JD skills directly constrain top marks
  const missingPenalty =
    jdSkills.length > 0
      ? Math.min(6, (missingRecommendedSkills.length / Math.max(1, jdSkills.length)) * 6)
      : Math.min(3, missingRecommendedSkills.length * 0.5);
  skillsScore = Math.max(0, skillsScore + 1 - missingPenalty);

  const skillsRelevance = clamp(
    skillsScore,
    0,
    RESUME_SCORING_RUBRIC.skillsRelevance.maxPoints
  );

  // -------------------------------------------------------------------------
  // 2. Projects & Experience (max 25)
  // -------------------------------------------------------------------------
  const projectLines = parsed.projects || [];
  const expLines = [...(parsed.workExperience || []), ...(parsed.internships || [])];
  const projectCount = projectLines.length;
  const expCount = expLines.length;
  const hasProjectsHeading = /\bprojects?\b/i.test(text);
  const hasExpHeading = /\b(experience|internship|employment)\b/i.test(text);
  const impactMetricsCount = countImpactMetrics(lines);
  const actionVerbMatches = ACTION_VERBS.filter((verb) =>
    new RegExp(`\\b${verb}\\b`, "i").test(lower)
  ).length;

  let projScore = 0;
  if (projectCount >= 6) projScore = 7;
  else if (projectCount >= 3) projScore = 5;
  else if (projectCount >= 1) projScore = 3;
  else if (hasProjectsHeading) projScore = 1;

  let expScore = 0;
  if (expCount >= 5) expScore = 8;
  else if (expCount >= 3) expScore = 6;
  else if (expCount >= 1) expScore = 4;
  else if (hasExpHeading) expScore = 1;

  const metricPoints = Math.min(5, impactMetricsCount * 1.5);
  const verbPoints = Math.min(5, actionVerbMatches * 0.65);

  const projectsAndExperience = clamp(
    projScore + expScore + metricPoints + verbPoints,
    0,
    RESUME_SCORING_RUBRIC.projectsAndExperience.maxPoints
  );

  // -------------------------------------------------------------------------
  // 3. Education & Qualifications (max 10)
  // -------------------------------------------------------------------------
  const hasEduHeading = /\beducation|academic\b/i.test(text);
  const hasDegree = /\b(b\.?tech|b\.?e\.?|b\.?s\.?|m\.?s\.?|m\.?tech|mba|bachelor|master|ph\.?d|diploma)\b/i.test(
    text
  );
  const hasGradeOrYear = /\b(cgpa|gpa|sgpa|20\d{2})\b/i.test(text);
  const certCount = parsed.certifications?.length || 0;
  const hasCerts = certCount > 0 || /\bcertificat/i.test(text);

  let eduScore = 0;
  if (hasEduHeading && (parsed.education?.length || 0) > 0) eduScore += 3;
  else if (hasEduHeading || (parsed.education?.length || 0) > 0) eduScore += 2;
  if (hasDegree) eduScore += 3;
  if (hasGradeOrYear) eduScore += 2;
  if (certCount >= 2) eduScore += 2;
  else if (hasCerts) eduScore += 1;

  const educationAndQualifications = clamp(
    eduScore,
    0,
    RESUME_SCORING_RUBRIC.educationAndQualifications.maxPoints
  );

  // -------------------------------------------------------------------------
  // 4. Resume Structure & Completeness (max 15)
  // -------------------------------------------------------------------------
  const hasEmail = Boolean(parsed.email || /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text));
  const hasPhone = Boolean(parsed.phone || /\d{7,}/.test(text));
  const hasName = Boolean(parsed.fullName);
  const hasSummary = /\b(summary|objective|profile)\b/i.test(text);
  const hasSkillsSection = /\bskills?\b/i.test(text);

  let structureScore = 0;
  if (hasEmail) structureScore += 2;
  if (hasPhone) structureScore += 2;
  if (hasName) structureScore += 1;
  if (hasSummary) structureScore += 2;
  if (hasSkillsSection) structureScore += 2;
  if (hasEduHeading) structureScore += 2;
  if ((hasProjectsHeading && projectCount > 0) || (hasExpHeading && expCount > 0)) structureScore += 2;
  if (wordCount >= 260 && wordCount <= 900) structureScore += 2;
  else if (wordCount >= 140 && wordCount <= 1150) structureScore += 1;

  const structureAndCompleteness = clamp(
    structureScore,
    0,
    RESUME_SCORING_RUBRIC.structureAndCompleteness.maxPoints
  );

  // -------------------------------------------------------------------------
  // 5. Keyword Relevance via Real NLP TF-IDF + Cosine Similarity (max 15)
  // -------------------------------------------------------------------------
  const pyNlp = options?.nlpOutput || null;
  const fallbackTfidf =
    !pyNlp?.tfidf?.active
      ? jobDescription
        ? computeTfIdfCosineSimilarity(text, jobDescription)
        : computeBaselineTfIdfRelevance(text)
      : null;

  const tfidfCosine = pyNlp?.tfidf?.active
    ? Number(pyNlp.tfidf.cosineSimilarity || 0)
    : Number(fallbackTfidf?.cosineSimilarity || 0);
  const skillsCosineSimilarity = pyNlp?.tfidf?.active
    ? Number(pyNlp.tfidf.skillsCosineSimilarity || 0)
    : 0;
  const semanticSim = pyNlp?.semantic?.active
    ? Number(pyNlp.semantic.semanticSimilarity || 0)
    : null;
  const topMatchedTerms = pyNlp?.tfidf?.active
    ? pyNlp.tfidf.topSharedTerms || []
    : fallbackTfidf?.topSharedTerms || [];
  const topResumeTerms = pyNlp?.tfidf?.active
    ? pyNlp.tfidf.topResumeTerms || []
    : fallbackTfidf?.topTargetTerms || [];
  const topJdTerms = pyNlp?.tfidf?.active ? pyNlp.tfidf.topJdTerms || [] : [];
  const missingJdTerms = pyNlp?.tfidf?.active ? pyNlp.tfidf.missingJdTerms || [] : [];
  const tfidfExplanation = pyNlp?.tfidf?.active
    ? pyNlp.tfidf.explanation || ""
    : "Calculated via Node.js TF-IDF vector cosine similarity.";
  const tfidfEngine = pyNlp?.tfidf?.active
    ? pyNlp.tfidf.engine || "scikit-learn"
    : "Node.js TF-IDF fallback";

  const hasGithub = /github\.com/i.test(text);
  const hasLinkedin = /linkedin\.com/i.test(text);
  const linkPoints = (hasGithub ? 1.5 : 0) + (hasLinkedin ? 1.5 : 0);

  const engineeringTerms = [
    "api",
    "database",
    "architecture",
    "testing",
    "deployment",
    "cloud",
    "performance",
    "security",
    "scalability",
    "ci/cd",
  ];
  const matchedEngTerms = engineeringTerms.filter((t) => lower.includes(t)).length;

  let keywordScore = 0;
  if (jobDescription) {
    const jdSkillOverlap =
      jdSkills.length > 0
        ? jdSkills.filter((s) => resumeSkillsLower.has(s.toLowerCase())).length / jdSkills.length
        : 0;
    // Cosine similarity (up to 7 pts) + JD skill overlap (up to 6 pts) + profile links (up to 2 pts)
    keywordScore =
      Math.min(7, tfidfCosine * 14) +
      jdSkillOverlap * 6 +
      Math.min(2, linkPoints);
  } else {
    // Baseline TF-IDF cosine similarity (up to 7 pts) + distinct eng terms (up to 5 pts) + links (up to 3 pts)
    keywordScore =
      Math.min(7, tfidfCosine * 14) +
      Math.min(5, matchedEngTerms * 0.85) +
      linkPoints;
  }

  const keywordRelevance = clamp(
    keywordScore,
    0,
    RESUME_SCORING_RUBRIC.keywordRelevance.maxPoints
  );

  // -------------------------------------------------------------------------
  // 6. Readability & Language (max 10) — zero free baseline
  // -------------------------------------------------------------------------
  const bulletLines = lines.filter((l) => /^[•●▪▫◦\-*]/.test(l)).length;
  const firstPersonCount = countPatternMatches(text, /\b(I|my|me|myself)\b/g);
  const avgWordsPerLine = wordCount / Math.max(1, lines.length);

  let readabilityScore = 0;
  if (bulletLines >= 6) readabilityScore += 3;
  else if (bulletLines >= 3) readabilityScore += 2;
  else if (bulletLines >= 1) readabilityScore += 1;

  if (actionVerbMatches >= 6) readabilityScore += 3;
  else if (actionVerbMatches >= 3) readabilityScore += 2;
  else if (actionVerbMatches >= 1) readabilityScore += 1;

  if (avgWordsPerLine >= 4 && avgWordsPerLine <= 22) readabilityScore += 2;
  else if (avgWordsPerLine >= 2.5) readabilityScore += 1;

  if (firstPersonCount === 0) readabilityScore += 2;
  else if (firstPersonCount <= 2) readabilityScore += 1;

  const readabilityAndLanguage = clamp(
    readabilityScore,
    0,
    RESUME_SCORING_RUBRIC.readabilityAndLanguage.maxPoints
  );

  const scoreBreakdown = {
    skillsRelevance,
    projectsAndExperience,
    educationAndQualifications,
    structureAndCompleteness,
    keywordRelevance,
    readabilityAndLanguage,
  };

  const overallScore = Object.values(scoreBreakdown).reduce((sum, val) => sum + val, 0);

  // Category-wise Explanations
  const scoreExplanations = {
    skillsRelevance: `Detected ${skillCount} technical skill(s) across ${domainCount}/5 domains (${contextualizedSkills} evidenced in projects/experience) and ${softSkills.length} soft skill(s).${
      missingRecommendedSkills.length > 0
        ? ` Missing: ${missingRecommendedSkills.slice(0, 4).join(", ")}.`
        : ""
    }`,
    projectsAndExperience: `Found ${projectCount} project line(s), ${expCount} experience/internship line(s), ${impactMetricsCount} non-academic quantified metric(s), and ${actionVerbMatches} action verb(s).`,
    educationAndQualifications: `Education entries: ${parsed.education?.length || 0}; degree keyword ${
      hasDegree ? "detected" : "missing"
    }; grade/year ${hasGradeOrYear ? "present" : "missing"}; ${certCount} certification(s).`,
    structureAndCompleteness: `Word count: ${wordCount} words. Contact header (${
      hasEmail && hasPhone ? "complete" : "incomplete"
    }), Summary (${hasSummary ? "present" : "missing"}), Skills (${
      hasSkillsSection ? "present" : "missing"
    }).`,
    keywordRelevance: `TF-IDF Cosine Similarity (${tfidfEngine}): ${Math.round(
      tfidfCosine * 100
    )}% against ${
      jobDescription ? "supplied job description" : "software engineering reference corpus"
    }. Matched ${matchedEngTerms}/10 engineering terms; ${
      hasGithub && hasLinkedin ? "GitHub & LinkedIn present" : "missing GitHub or LinkedIn URL"
    }.`,
    readabilityAndLanguage: `${bulletLines} bullet line(s), ${actionVerbMatches} action verb(s), ${firstPersonCount} first-person pronoun(s), avg ${avgWordsPerLine.toFixed(
      1
    )} words/line.`,
  };

  // Diagnostics & Missing Sections
  const missingSections = [];
  if (!hasSummary) missingSections.push("Professional Summary");
  if (!hasSkillsSection) missingSections.push("Technical Skills");
  if (!hasProjectsHeading && projectCount === 0) missingSections.push("Projects");
  if (!hasExpHeading && expCount === 0) missingSections.push("Work Experience / Internships");
  if (!hasEduHeading && (parsed.education?.length || 0) === 0) missingSections.push("Education");
  if (!hasCerts) missingSections.push("Certifications");

  const weakPoints = [];
  if (expCount === 0) {
    weakPoints.push("No formal work experience or internship entries detected.");
  }
  if (impactMetricsCount < 2) {
    weakPoints.push(
      "Few quantified project/experience outcomes (e.g., latency %, users served, or throughput gains)."
    );
  }
  if (skillCount < 6) {
    weakPoints.push("Limited breadth of explicitly listed technical skills and tools.");
  }
  if (actionVerbMatches < 3) {
    weakPoints.push("Bullet points rely on passive phrasing instead of strong engineering action verbs.");
  }
  if (!hasGithub || !hasLinkedin) {
    weakPoints.push("Missing GitHub or LinkedIn profile link in the contact header.");
  }
  if (wordCount < 180) {
    weakPoints.push("Resume content is brief and lacks sufficient technical context.");
  } else if (wordCount > 1100) {
    weakPoints.push("Resume is dense; tightening bullets to 1–2 lines will improve recruiter scan speed.");
  }
  if (jobDescription && tfidfCosine < 0.2) {
    weakPoints.push(
      `Low TF-IDF alignment (${Math.round(
        tfidfCosine * 100
      )}%) with the supplied job description.`
    );
  }

  const grammarSuggestions = [];
  if (firstPersonCount > 0) {
    grammarSuggestions.push(
      `Remove first-person pronouns (${firstPersonCount} detected such as "I" or "my") and lead bullets with past-tense action verbs.`
    );
  }
  if (actionVerbMatches < 4) {
    grammarSuggestions.push(
      "Begin project and experience bullets with impact verbs such as Built, Designed, Optimized, Implemented, or Reduced."
    );
  }
  if (grammarSuggestions.length === 0) {
    grammarSuggestions.push(
      "Maintain consistent verb tense (past tense for completed roles/projects, present tense for active work)."
    );
  }

  const formattingRecommendations = [];
  if (bulletLines < 4) {
    formattingRecommendations.push(
      "Use clean bullet points under Experience and Projects instead of dense paragraphs."
    );
  }
  if (!hasEmail || !hasPhone) {
    formattingRecommendations.push(
      "Ensure both email address and phone number appear cleanly in the contact header."
    );
  }
  formattingRecommendations.push(
    "Keep section headings standard (Summary, Skills, Experience, Projects, Education) for reliable ATS parsing."
  );

  const actionableSuggestions = [
    ...(impactMetricsCount < 2
      ? ["Add 1–2 quantified impact metrics to each top project or internship (e.g., 'Reduced API latency by 35%')."]
      : []),
    ...(missingSections.includes("Professional Summary")
      ? ["Add a 2–3 line Professional Summary highlighting your target role, core stack, and strongest outcome."]
      : []),
    ...(missingRecommendedSkills.length > 0
      ? [
          `Close high-priority skill gaps (${missingRecommendedSkills
            .slice(0, 4)
            .join(", ")}) with hands-on projects if targeting this role.`,
        ]
      : []),
    ...(!hasGithub || !hasLinkedin
      ? ["Include direct GitHub and LinkedIn URLs in your contact header."]
      : []),
    "Contextualize listed skills inside project and experience bullets rather than listing them only in a header.",
  ];

  const atsRating =
    structureAndCompleteness >= 12 && missingSections.length <= 1 && overallScore >= 65
      ? "High"
      : structureAndCompleteness >= 8 && overallScore >= 40
      ? "Moderate"
      : "Low";

  const atsSummary =
    atsRating === "High"
      ? "Clear section structure, contact completeness, and strong keyword evidence support reliable ATS parsing."
      : atsRating === "Moderate"
      ? "Core sections are present, though missing sections, weak metrics, or skill gaps limit overall competitiveness."
      : "Critical sections, readable bullets, or technical evidence are missing; prioritize structural and content fixes.";

  const skillGapRoadmap = buildSkillGapRoadmap(missingRecommendedSkills);
  const baseStatus = getNlpPipelineStatus({ geminiActive: false });
  const nlpPipelineStatus = pyNlp
    ? {
        tfidfKeywordAnalysis: {
          active: Boolean(pyNlp.tfidf?.active),
          engine: pyNlp.tfidf?.engine || "Node.js TF-IDF fallback",
        },
        cosineSimilarity: {
          active: Boolean(pyNlp.tfidf?.active),
          engine: pyNlp.tfidf?.engine || "Node.js TF-IDF fallback",
        },
        spacyNer: pyNlp.spacy || baseStatus.spacyNer,
        nltkPreprocessing: pyNlp.nltk || baseStatus.nltkPreprocessing,
        sentenceTransformers: pyNlp.semantic || baseStatus.sentenceTransformers,
        geminiContextualEval: baseStatus.geminiContextualEval,
      }
    : baseStatus;

  const scoreDeductions = [];
  if (skillsRelevance < RESUME_SCORING_RUBRIC.skillsRelevance.maxPoints) {
    const lost = RESUME_SCORING_RUBRIC.skillsRelevance.maxPoints - skillsRelevance;
    scoreDeductions.push(
      `Skills Relevance (-${lost} pts): ${
        missingRecommendedSkills.length > 0
          ? `Missing recommended/JD skills (${missingRecommendedSkills.slice(0, 4).join(", ")})`
          : "Increase domain breadth and contextualize skills inside projects/experience."
      }`
    );
  }
  if (projectsAndExperience < RESUME_SCORING_RUBRIC.projectsAndExperience.maxPoints) {
    const lost = RESUME_SCORING_RUBRIC.projectsAndExperience.maxPoints - projectsAndExperience;
    scoreDeductions.push(
      `Projects & Experience (-${lost} pts): ${
        expCount === 0
          ? "No formal work/internship lines detected; "
          : ""
      }${impactMetricsCount < 2 ? "add quantified non-academic metrics; " : ""}${
        projectCount < 3 ? "expand project bullets with architecture details." : "strengthen action-verb impact."
      }`
    );
  }
  if (educationAndQualifications < RESUME_SCORING_RUBRIC.educationAndQualifications.maxPoints) {
    const lost = RESUME_SCORING_RUBRIC.educationAndQualifications.maxPoints - educationAndQualifications;
    scoreDeductions.push(
      `Education & Qualifications (-${lost} pts): Missing degree/grade/graduation year or verified certifications.`
    );
  }
  if (structureAndCompleteness < RESUME_SCORING_RUBRIC.structureAndCompleteness.maxPoints) {
    const lost = RESUME_SCORING_RUBRIC.structureAndCompleteness.maxPoints - structureAndCompleteness;
    scoreDeductions.push(
      `Structure & Completeness (-${lost} pts): ${
        missingSections.length > 0
          ? `Missing sections (${missingSections.slice(0, 3).join(", ")})`
          : "Adjust word-count balance (ideal 260–900 words) and contact header."
      }`
    );
  }
  if (keywordRelevance < RESUME_SCORING_RUBRIC.keywordRelevance.maxPoints) {
    const lost = RESUME_SCORING_RUBRIC.keywordRelevance.maxPoints - keywordRelevance;
    scoreDeductions.push(
      `Keyword Relevance (-${lost} pts): TF-IDF cosine similarity (${Math.round(
        tfidfCosine * 100
      )}%) or GitHub/LinkedIn links and engineering keywords can be strengthened.`
    );
  }
  if (readabilityAndLanguage < RESUME_SCORING_RUBRIC.readabilityAndLanguage.maxPoints) {
    const lost = RESUME_SCORING_RUBRIC.readabilityAndLanguage.maxPoints - readabilityAndLanguage;
    scoreDeductions.push(
      `Readability & Language (-${lost} pts): ${
        firstPersonCount > 0 ? "Remove first-person pronouns; " : ""
      }use crisp bullet points starting with strong action verbs.`
    );
  }

  const bulletSuggestions = [
    ...(impactMetricsCount < 2
      ? ["Quantify project/internship bullets with real outcomes (e.g., 'Engineered REST API in Node.js reducing p95 latency by 30%')."]
      : []),
    ...(actionVerbMatches < 4
      ? ["Open every bullet with a strong engineering verb (Architected, Built, Optimized, Automated) followed by stack and result."]
      : []),
    "Keep each bullet to 1–2 lines focusing on architecture decisions, scale, or measurable improvement.",
  ];

  return {
    overallScore,
    scoreBreakdown,
    scoreExplanations,
    scoreDeductions,
    bulletSuggestions,
    nlpPipelineStatus,
    tfidfMetrics: {
      cosineSimilarity: tfidfCosine,
      skillsCosineSimilarity,
      topMatchedTerms,
      topResumeTerms,
      topJdTerms,
      missingJdTerms,
      evaluatedAgainst: jobDescription ? "job-description" : "engineering-baseline",
      engine: tfidfEngine,
      explanation: tfidfExplanation,
    },
    nlpDetails: {
      spacyEntities: pyNlp?.spacy?.entities || [],
      spacyOrganizations: pyNlp?.spacy?.organizations || [],
      spacyLocations: pyNlp?.spacy?.locations || [],
      spacyDates: pyNlp?.spacy?.dates || [],
      nltkTokenCount: pyNlp?.nltk?.tokenCount || 0,
      nltkUniqueTokens: pyNlp?.nltk?.uniqueTokenCount || 0,
      nltkSampleTokens: pyNlp?.nltk?.sampleTokens || [],
      semanticSimilarity: semanticSim,
      semanticFallback: pyNlp?.semantic?.fallback || "tf-idf",
    },
    skillAnalysis: {
      technicalSkills,
      softSkills,
      missingRecommendedSkills,
    },
    skillGapRoadmap,
    atsSuggestions: {
      atsCompatibility: {
        rating: atsRating,
        summary: atsSummary,
      },
      educationSummary:
        parsed.education?.length > 0
          ? `Detected ${parsed.education.length} education line(s): ${parsed.education.slice(0, 2).join(" | ")}`
          : hasEduHeading
          ? "Education heading found, though structured degree lines were sparse."
          : "No dedicated Education section detected.",
      experienceSummary:
        expCount > 0
          ? `Detected ${expCount} experience/internship line(s) with ${actionVerbMatches} action verb(s) and ${impactMetricsCount} quantified impact metric(s).`
          : "No formal work experience or internship section detected; highlight substantial projects with measurable outcomes.",
      projectQualityAssessment:
        projectCount > 0
          ? `Detected ${projectCount} project line(s) and ${impactMetricsCount} quantified impact metric(s). ${
              impactMetricsCount >= 2
                ? "Good use of measurable outcomes."
                : "Strengthen project bullets with architecture choices and measurable results."
            }`
          : "Add a dedicated Projects section showcasing 2–3 builds with stack, role, and measurable results.",
      missingSections,
      weakPoints: weakPoints.slice(0, 6),
      grammarSuggestions,
      formattingRecommendations,
      actionableSuggestions: actionableSuggestions.slice(0, 6),
    },
    analysisSource: "rule-based",
  };
}
