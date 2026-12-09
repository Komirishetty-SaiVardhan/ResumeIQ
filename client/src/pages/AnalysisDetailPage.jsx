import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileText,
  BookOpen,
  Briefcase,
  Lightbulb,
  Info,
  ShieldCheck,
  Download,
  Compass,
  ArrowUpRight,
} from "lucide-react";
import AppShell from "../components/AppShell";
import { ScoreGauge, ScoreBreakdownCharts } from "../components/ScoreCharts";
import JobMatchPanel from "../components/JobMatchPanel";
import { fetchAnalysisById, extractErrorMessage } from "../services/api";
import { downloadAnalysisReport } from "../utils/reportExport";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";

export default function AnalysisDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "admin";
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAnalysisById(id)
      .then((data) => {
        if (active) {
          setPayload(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractErrorMessage(err, "Unable to load analysis report."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <AppShell title="Resume Report" subtitle="Loading diagnostic evaluation...">
        <div className="space-y-4">
          <div className="h-44 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 animate-pulse" />
          <div className="h-64 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 animate-pulse" />
        </div>
      </AppShell>
    );
  }

  if (error || !payload?.analysis) {
    return (
      <AppShell title="Analysis Not Found">
        <div className="max-w-xl mx-auto bg-white dark:bg-navy-900 rounded-2xl border border-rose-200 dark:border-rose-800 p-6 text-center">
          <p className="text-sm text-rose-600 dark:text-rose-300 mb-4">
            {error || "Analysis not found."}
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 dark:bg-violetBrand-600 text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Workspace
          </Link>
        </div>
      </AppShell>
    );
  }

  const { analysis, rubric, disclaimers } = payload;
  const resume = analysis.resumeId || {};
  const parsed = resume.parsedData || {};
  const skills = analysis.skillAnalysis || {};
  const ats = analysis.atsSuggestions || {};
  const atsRating = ats.atsCompatibility?.rating || "Moderate";
  const roadmap = analysis.skillGapRoadmap || [];
  const explanations = analysis.scoreExplanations || {};
  const scoreDeductions = analysis.scoreDeductions || [];
  const bulletSuggestions = analysis.bulletSuggestions || [];
  const nlpStatus = analysis.nlpPipelineStatus || null;
  const tfidfMetrics = analysis.tfidfMetrics || null;
  const nlpDetails = analysis.nlpDetails || null;

  const atsBadgeClass =
    atsRating === "High"
      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
      : atsRating === "Moderate"
      ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
      : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800";

  const handleDownload = () => {
    downloadAnalysisReport(analysis);
    toast.success("Report downloaded.");
  };

  return (
    <AppShell
      title={resume.originalFilename || "Resume Intelligence Report"}
      subtitle={`Evaluated ${new Date(analysis.createdAt).toLocaleString()}${
        parsed.fullName ? ` • Candidate: ${parsed.fullName}` : ""
      }`}
    >
      <div className="space-y-8">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Overview
          </Link>

          <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
            <span className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${atsBadgeClass}`}>
              <ShieldCheck className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
              ATS Compatibility: {atsRating}
            </span>
            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
              <Sparkles className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
              {analysis.analysisSource === "gemini-hybrid"
                ? "Gemini Hybrid + Rubric"
                : analysis.analysisSource === "gemini"
                ? "Gemini AI Engine"
                : "Rule-Based + TF-IDF"}
            </span>
            <button
              type="button"
              onClick={handleDownload}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-semibold text-navy-900 dark:text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Report
            </button>
          </div>
        </div>

        {/* Score Overview Card */}
        <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-sm p-4 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="flex justify-center md:border-r md:border-slate-100 dark:md:border-navy-800 md:pr-6">
            <ScoreGauge score={analysis.overallScore} />
          </div>

          <div className="md:col-span-2 space-y-4">
            <div>
              <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-violetBrand-600 dark:text-violet-400" />
                ATS Compatibility & Quality Summary
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                {ats.atsCompatibility?.summary}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries(analysis.scoreBreakdown || {}).map(([key, val]) => {
                const max = rubric?.[key]?.maxPoints || 25;
                const label = rubric?.[key]?.label || key;
                const explanation = explanations[key];
                return (
                  <div
                    key={key}
                    className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 p-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{label}</div>
                      <div className="text-base font-bold text-navy-900 dark:text-white mt-0.5">
                        {val} <span className="text-xs font-normal text-slate-400">/ {max}</span>
                      </div>
                    </div>
                    {explanation && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-snug">
                        {explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 p-3 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Info className="w-4 h-4 shrink-0 text-violetBrand-600 dark:text-violet-400 mt-0.5" />
              <span>
                {disclaimers?.score ||
                  "ATS scores are estimates derived from structured rubric criteria and vary across recruitment systems (Greenhouse, Lever, Workday, Taleo)."}
              </span>
            </div>
          </div>
        </div>

        {/* Charts */}
        <ScoreBreakdownCharts scoreBreakdown={analysis.scoreBreakdown} rubric={rubric} />

        {/* Admin-Only Technical NLP Pipeline Verification */}
        {isAdmin && (nlpStatus || tfidfMetrics) && (
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                Admin Technical Pipeline Telemetry
              </h3>
              {tfidfMetrics && (
                <span className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400">
                  TF-IDF Cosine Similarity: {Math.round((tfidfMetrics.cosineSimilarity || 0) * 100)}% (
                  {tfidfMetrics.evaluatedAgainst === "job-description"
                    ? "vs Job Description"
                    : "vs Engineering Baseline"}
                  )
                </span>
              )}
            </div>

            {nlpStatus && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {[
                  { key: "tfidfKeywordAnalysis", label: "TF-IDF Keyword Analysis" },
                  { key: "cosineSimilarity", label: "Cosine Similarity" },
                  { key: "geminiContextualEval", label: "Gemini Contextual Eval" },
                  { key: "spacyNer", label: "spaCy Skill / Entity NER" },
                  { key: "nltkPreprocessing", label: "NLTK Preprocessing" },
                  { key: "sentenceTransformers", label: "Sentence Transformers" },
                ].map(({ key, label }) => {
                  const statusObj = nlpStatus[key];
                  if (!statusObj) return null;
                  return (
                    <div
                      key={key}
                      className="rounded-xl border border-slate-200 dark:border-navy-800 bg-slate-50 dark:bg-navy-950/50 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate" title={statusObj.reason || statusObj.engine}>
                        {label}
                      </span>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          statusObj.active
                            ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                            : "bg-slate-200 dark:bg-navy-800 text-slate-600 dark:text-slate-400"
                        }`}
                        title={statusObj.reason || statusObj.engine}
                      >
                        {statusObj.active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Extracted NLP Evidence (TF-IDF Terms, spaCy NER, NLTK Tokens) */}
            {(tfidfMetrics?.explanation || nlpDetails?.spacyOrganizations?.length > 0 || nlpDetails?.nltkTokenCount > 0) && (
              <div className="pt-2 border-t border-slate-100 dark:border-navy-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {tfidfMetrics?.explanation && <p>{tfidfMetrics.explanation}</p>}
                <div className="flex flex-wrap gap-4">
                  {tfidfMetrics?.topResumeTerms?.length > 0 && (
                    <span>
                      <strong className="text-navy-900 dark:text-white">Top TF-IDF Terms:</strong>{" "}
                      {tfidfMetrics.topResumeTerms.slice(0, 6).join(", ")}
                    </span>
                  )}
                  {nlpDetails?.nltkTokenCount > 0 && (
                    <span>
                      <strong className="text-navy-900 dark:text-white">NLTK Tokens:</strong>{" "}
                      {nlpDetails.nltkTokenCount} ({nlpDetails.nltkUniqueTokens || 0} unique lemmas)
                    </span>
                  )}
                  {nlpDetails?.spacyOrganizations?.length > 0 && (
                    <span>
                      <strong className="text-navy-900 dark:text-white">spaCy Orgs:</strong>{" "}
                      {nlpDetails.spacyOrganizations.slice(0, 4).join(", ")}
                    </span>
                  )}
                  {nlpDetails?.spacyDates?.length > 0 && (
                    <span>
                      <strong className="text-navy-900 dark:text-white">spaCy Dates:</strong>{" "}
                      {nlpDetails.spacyDates.slice(0, 4).join(", ")}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* User-Facing Evaluation Feedback: Score Deductions & Bullet Suggestions */}
        {(scoreDeductions.length > 0 || bulletSuggestions.length > 0) && (
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5 space-y-4">
            <h3 className="text-sm font-bold text-navy-900 dark:text-white">
              ATS Score Audit & Bullet Improvements
            </h3>

            {scoreDeductions.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-navy-900 dark:text-white mb-1.5">
                  Score Deductions Explained
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {scoreDeductions.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              </div>
            )}

            {bulletSuggestions.length > 0 && (
              <div className={scoreDeductions.length > 0 ? "pt-3 border-t border-slate-100 dark:border-navy-800" : ""}>
                <p className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400 mb-1.5">
                  Bullet-Point Improvement Suggestions
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {bulletSuggestions.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Skills Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5">
            <h3 className="text-sm font-bold text-navy-900 dark:text-white mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Detected Technical Skills ({skills.technicalSkills?.length || 0})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {skills.technicalSkills?.length > 0 ? (
                skills.technicalSkills.map((s) => (
                  <span
                    key={s}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">No technical skills detected.</span>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5">
            <h3 className="text-sm font-bold text-navy-900 dark:text-white mb-3 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-violetBrand-600 dark:text-violet-400" />
              Soft Skills Detected ({skills.softSkills?.length || 0})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {skills.softSkills?.length > 0 ? (
                skills.softSkills.map((s) => (
                  <span
                    key={s}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">
                  Weave collaboration, ownership, and leadership examples into project bullets.
                </span>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5">
            <h3 className="text-sm font-bold text-navy-900 dark:text-white mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Missing Recommended Skills
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {skills.missingRecommendedSkills?.length > 0 ? (
                skills.missingRecommendedSkills.map((s) => (
                  <span
                    key={s}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                  >
                    + {s}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">
                  Solid breadth across core engineering skills!
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Section-by-Section & Actionable Improvements */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-6 space-y-4">
            <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-violetBrand-600 dark:text-violet-400" />
              Section-by-Section Assessment
            </h2>

            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
                <span className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 block mb-1">
                  Experience & Internships
                </span>
                <p className="text-slate-700 dark:text-slate-200">{ats.experienceSummary}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
                <span className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 block mb-1">
                  Project Quality
                </span>
                <p className="text-slate-700 dark:text-slate-200">{ats.projectQualityAssessment}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
                <span className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 block mb-1">
                  Education
                </span>
                <p className="text-slate-700 dark:text-slate-200">{ats.educationSummary}</p>
              </div>
            </div>

            {ats.missingSections?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-2">
                  Missing or Unclear Sections
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {ats.missingSections.map((sec) => (
                    <span
                      key={sec}
                      className="px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                    >
                      {sec}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-6 space-y-4">
            <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-500" />
              Actionable Improvements
            </h2>

            {ats.actionableSuggestions?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-violetBrand-600 dark:text-violet-400 mb-2">
                  Top Priority Actions
                </h4>
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                  {ats.actionableSuggestions.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {ats.weakPoints?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Weak Points Identified
                </h4>
                <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                  {ats.weakPoints.map((wp, idx) => (
                    <li key={idx}>{wp}</li>
                  ))}
                </ul>
              </div>
            )}

            {(ats.grammarSuggestions?.length > 0 || ats.formattingRecommendations?.length > 0) && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Grammar & Formatting Evaluation
                </h4>
                <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                  {[...(ats.grammarSuggestions || []), ...(ats.formattingRecommendations || [])].map(
                    (note, idx) => (
                      <li key={idx}>{note}</li>
                    )
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Skill Gap Roadmap Preview */}
        {roadmap.length > 0 && (
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
                <Compass className="w-5 h-5 text-violetBrand-600 dark:text-violet-400" />
                Skill Gap Learning Roadmap
              </h2>
              <Link
                to="/skill-gap"
                className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400 hover:underline flex items-center gap-1"
              >
                Open Interactive Checklist
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roadmap.slice(0, 3).map((item) => (
                <div
                  key={item.skill}
                  className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-navy-900 dark:text-white">{item.skill}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                      {item.priority}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{item.actionStep}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Job Description Matcher */}
        <JobMatchPanel
          analysisId={analysis._id}
          existingMatches={analysis.jobMatchResults || []}
          disclaimer={disclaimers?.jobMatch}
          onMatchAdded={(updatedAnalysis) =>
            setPayload((prev) => ({
              ...prev,
              analysis: { ...prev.analysis, jobMatchResults: updatedAnalysis.jobMatchResults },
            }))
          }
        />
      </div>
    </AppShell>
  );
}
