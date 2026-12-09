import { JOB_MATCH_WEIGHTS } from "../config/scoringConfig.js";
import { extractCanonicalSkills } from "../config/skillsCatalog.js";
import { computeTfIdfCosineSimilarity } from "./nlpMetricsService.js";

const STOPWORDS = new Set([
  "about", "above", "across", "after", "again", "against", "align", "also", "among",
  "and", "any", "are", "around", "basis", "because", "been", "before", "being",
  "between", "both", "build", "building", "candidates", "collaborate", "company",
  "could", "create", "degree", "deliver", "demonstrated", "description", "design",
  "develop", "developer", "development", "duties", "each", "either", "engineer",
  "engineering", "ensure", "environment", "equivalent", "every", "excellent",
  "experience", "familiarity", "fast", "from", "full", "good", "great", "have",
  "having", "help", "high", "ideal", "including", "into", "join", "knowledge",
  "large", "level", "like", "looking", "maintain", "make", "more", "most", "must",
  "need", "nice", "only", "other", "over", "part", "people", "plus", "position",
  "preferred", "problem", "problems", "product", "products", "proficiency",
  "proficient", "qualified", "related", "required", "requirements", "responsibilities",
  "role", "same", "scale", "seeking", "should", "similar", "skills", "software",
  "solutions", "some", "strong", "such", "support", "system", "systems", "team",
  "teams", "technical", "technologies", "technology", "than", "that", "their",
  "them", "then", "there", "these", "they", "this", "those", "through", "time",
  "tools", "understanding", "using", "very", "want", "well", "what", "when",
  "where", "which", "while", "will", "with", "within", "work", "working", "would",
  "years", "your",
]);

function extractDomainKeywords(jobDescription, jdSkills) {
  const skillTokens = new Set(jdSkills.map((s) => s.toLowerCase()));
  const words = (jobDescription || "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w) && !skillTokens.has(w) && !/^\d+$/.test(w));

  const counts = new Map();
  for (const word of words) {
    counts.set(word, (counts.get(word) || 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([word]) => word);
}

/**
 * Computes weighted alignment between a Resume and a target Job Description
 * using canonical skill overlap, domain keyword match, TF-IDF cosine similarity, and project evidence.
 */
export function evaluateJobMatch(resume, { jobTitle = "Target Role", jobDescription, nlpOutput = null }) {
  const resumeText = resume.extractedText || "";
  const resumeLower = resumeText.toLowerCase();
  const parsed = resume.parsedData || {};

  const resumeSkills = new Set([
    ...extractCanonicalSkills(resumeText),
    ...(parsed.technicalSkills || []).filter((s) => resumeLower.includes(s.toLowerCase())),
  ]);
  const resumeSkillsLower = new Set(Array.from(resumeSkills).map((s) => s.toLowerCase()));

  const jdSkills = extractCanonicalSkills(jobDescription);
  const matchingSkills = jdSkills.filter((skill) => resumeSkillsLower.has(skill.toLowerCase()));
  const missingSkills = jdSkills.filter((skill) => !resumeSkillsLower.has(skill.toLowerCase()));

  const jdKeywords = extractDomainKeywords(jobDescription, jdSkills);
  const matchingKeywords = jdKeywords.filter((kw) => resumeLower.includes(kw));
  const missingKeywords = jdKeywords.filter((kw) => !resumeLower.includes(kw));

  const tfidf = nlpOutput?.tfidf?.active
    ? {
        cosineSimilarity: Number(nlpOutput.tfidf.cosineSimilarity || 0),
        skillsCosineSimilarity: Number(nlpOutput.tfidf.skillsCosineSimilarity || 0),
        engine: nlpOutput.tfidf.engine || "scikit-learn",
      }
    : {
        ...computeTfIdfCosineSimilarity(resumeText, jobDescription),
        skillsCosineSimilarity: 0,
        engine: "Node.js TF-IDF fallback",
      };

  const semanticSimilarity = nlpOutput?.semantic?.active
    ? Number(nlpOutput.semantic.semanticSimilarity || 0)
    : null;

  // Evaluate project & experience relevance against JD skills + keywords
  const candidateEntries = [
    ...(parsed.projects || []),
    ...(parsed.workExperience || []),
    ...(parsed.internships || []),
  ];
  const jdTermsLower = [
    ...jdSkills.map((s) => s.toLowerCase()),
    ...jdKeywords.slice(0, 8),
  ];

  const relevantProjects = candidateEntries
    .filter((entry) => {
      const entryLower = entry.toLowerCase();
      return jdTermsLower.some((term) => entryLower.includes(term));
    })
    .slice(0, 5);

  // Strict zero-inflation ratios: if JD specifies skills and none match, skillRatio = 0!
  const skillRatio =
    jdSkills.length > 0
      ? matchingSkills.length / jdSkills.length
      : tfidf.cosineSimilarity;

  const exactKeywordRatio = jdKeywords.length > 0 ? matchingKeywords.length / jdKeywords.length : 0;
  const tfidfBoost = Math.min(1, tfidf.cosineSimilarity * 1.6);
  const keywordCompositeRatio =
    semanticSimilarity !== null
      ? exactKeywordRatio * 0.45 + tfidfBoost * 0.3 + semanticSimilarity * 0.25
      : exactKeywordRatio * 0.6 + tfidfBoost * 0.4;

  const projectRatio =
    candidateEntries.length > 0
      ? Math.min(1, relevantProjects.length / Math.min(2, candidateEntries.length))
      : jdTermsLower.some((t) => resumeLower.includes(t))
      ? 0.25
      : 0;

  const weightedScore =
    skillRatio * JOB_MATCH_WEIGHTS.technicalSkills +
    keywordCompositeRatio * JOB_MATCH_WEIGHTS.keywords +
    projectRatio * JOB_MATCH_WEIGHTS.projectRelevance;

  const matchScore = Math.max(0, Math.min(100, Math.round(weightedScore * 100)));

  const recommendedSkills = missingSkills.slice(0, 6);
  const suggestions = [];

  if (missingSkills.length > 0) {
    suggestions.push(
      `Highlight or build hands-on evidence for missing required skills: ${missingSkills
        .slice(0, 5)
        .join(", ")}.`
    );
  } else if (jdSkills.length > 0) {
    suggestions.push("Your resume covers the core technical skills listed in this job description.");
  }

  if (missingKeywords.length > 0) {
    suggestions.push(
      `Incorporate relevant domain terms naturally into your summary and bullets: ${missingKeywords
        .slice(0, 5)
        .join(", ")}.`
    );
  }

  if (relevantProjects.length === 0) {
    suggestions.push(
      `No existing project/experience entries match "${jobTitle}" terms; tailor or add a relevant project.`
    );
  } else {
    suggestions.push(
      `Lead with your most relevant project/experience entries (${relevantProjects.length} matched role terms).`
    );
  }

  if (matchScore < 45) {
    suggestions.push(
      `Low overall alignment (${matchScore}% match, ${Math.round(
        tfidf.cosineSimilarity * 100
      )}% TF-IDF similarity). Consider targeting roles closer to your stack or completing missing skills first.`
    );
  }

  return {
    jobTitle: jobTitle.trim() || "Target Role",
    jobDescriptionPreview: jobDescription.trim().slice(0, 240),
    matchScore,
    matchingSkills,
    missingSkills,
    matchingKeywords,
    missingKeywords,
    relevantProjects,
    recommendedSkills,
    suggestions,
    scoringMethod: `tfidf (${tfidf.engine})${semanticSimilarity !== null ? " + semantic" : ""} + weighted-rule-based`,
    cosineSimilarity: tfidf.cosineSimilarity,
    skillsCosineSimilarity: tfidf.skillsCosineSimilarity || 0,
    semanticSimilarity,
  };
}
