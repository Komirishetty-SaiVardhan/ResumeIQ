/**
 * Generates and downloads a structured text/markdown diagnostic report for any resume analysis.
 */
export function downloadAnalysisReport(analysis) {
  if (!analysis) return;

  const filenameBase = (analysis.resumeId?.originalFilename || "resume")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_");

  const breakdown = analysis.scoreBreakdown || {};
  const skills = analysis.skillAnalysis || {};
  const ats = analysis.atsSuggestions || {};
  const matches = analysis.jobMatchResults || [];
  const tfidf = analysis.tfidfMetrics || {};
  const nlp = analysis.nlpDetails || {};
  const deductions = analysis.scoreDeductions || [];

  const lines = [
    `RESUMEIQ — RESUME INTELLIGENCE REPORT`,
    `============================================================`,
    `Resume File: ${analysis.resumeId?.originalFilename || "Resume"}`,
    `Analyzed On: ${new Date(analysis.createdAt).toLocaleString()}`,
    `Analysis Engine: ${analysis.analysisSource === "gemini" ? "Gemini AI" : "Rule-Based Heuristic"}`,
    `Estimated Overall Score: ${analysis.overallScore} / 100`,
    `Estimated ATS Compatibility: ${ats.atsCompatibility?.rating || "Moderate"}`,
    ``,
    `NOTE: ATS compatibility and quality scores are transparent estimates`,
    `and vary across recruitment systems (Greenhouse, Lever, Workday, etc.).`,
    ``,
    `SCORE BREAKDOWN`,
    `------------------------------------------------------------`,
    `- Skills Relevance: ${breakdown.skillsRelevance ?? 0} / 25`,
    `- Projects & Experience: ${breakdown.projectsAndExperience ?? 0} / 25`,
    `- Education & Qualifications: ${breakdown.educationAndQualifications ?? 0} / 10`,
    `- Structure & Completeness: ${breakdown.structureAndCompleteness ?? 0} / 15`,
    `- Keyword Relevance: ${breakdown.keywordRelevance ?? 0} / 15`,
    `- Readability & Language: ${breakdown.readabilityAndLanguage ?? 0} / 10`,
    ``,
    `SCORE DEDUCTIONS`,
    `------------------------------------------------------------`,
    ...(deductions.length > 0 ? deductions.map((d) => `- ${d}`) : ["None"]),
    ``,
    `NLP & SIMILARITY TELEMETRY`,
    `------------------------------------------------------------`,
    `TF-IDF Engine: ${tfidf.engine || "N/A"}`,
    `TF-IDF Cosine Similarity: ${Math.round((tfidf.cosineSimilarity || 0) * 100)}%`,
    `Top Resume TF-IDF Terms: ${(tfidf.topResumeTerms || []).join(", ") || "N/A"}`,
    `NLTK Normalized Tokens: ${nlp.nltkTokenCount || 0}`,
    `spaCy Organizations: ${(nlp.spacyOrganizations || []).join(", ") || "None"}`,
    ``,
    `SKILLS SUMMARY`,
    `------------------------------------------------------------`,
    `Technical Skills: ${(skills.technicalSkills || []).join(", ") || "None detected"}`,
    `Soft Skills: ${(skills.softSkills || []).join(", ") || "None detected"}`,
    `Recommended Skills to Add: ${(skills.missingRecommendedSkills || []).join(", ") || "None"}`,
    ``,
    `SECTION ASSESSMENT`,
    `------------------------------------------------------------`,
    `ATS Summary: ${ats.atsCompatibility?.summary || ""}`,
    `Experience: ${ats.experienceSummary || ""}`,
    `Projects: ${ats.projectQualityAssessment || ""}`,
    `Education: ${ats.educationSummary || ""}`,
    ``,
    `ACTIONABLE IMPROVEMENTS`,
    `------------------------------------------------------------`,
    ...(ats.actionableSuggestions || []).map((s, i) => `${i + 1}. ${s}`),
    ``,
    `WEAK POINTS`,
    `------------------------------------------------------------`,
    ...(ats.weakPoints || []).map((w) => `- ${w}`),
  ];

  if (matches.length > 0) {
    lines.push(``, `JOB DESCRIPTION MATCHES`, `------------------------------------------------------------`);
    matches.forEach((m) => {
      lines.push(
        `* ${m.jobTitle}: ${m.matchScore}% alignment`,
        `  Matching Skills: ${(m.matchingSkills || []).join(", ") || "None"}`,
        `  Missing Skills: ${(m.missingSkills || []).join(", ") || "None"}`
      );
    });
  }

  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filenameBase}-resumeiq-report.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
