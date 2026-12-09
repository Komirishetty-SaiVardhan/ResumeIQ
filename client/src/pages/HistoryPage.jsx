import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileText,
  Trash2,
  Sparkles,
  ArrowUpRight,
  Clock,
  AlertCircle,
  Download,
  GitCompare,
} from "lucide-react";
import AppShell from "../components/AppShell";
import { getScoreTier } from "../components/ScoreCharts";
import {
  fetchResumes,
  fetchAnalyses,
  runResumeAnalysis,
  deleteResumeById,
  deleteAnalysisById,
  extractErrorMessage,
} from "../services/api";
import { downloadAnalysisReport } from "../utils/reportExport";
import { useToast } from "../context/ToastContext";

export default function HistoryPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [resumes, setResumes] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyResumeId, setBusyResumeId] = useState(null);
  const [error, setError] = useState("");

  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([fetchResumes(), fetchAnalyses()])
      .then(([resumesList, analysesPayload]) => {
        if (active) {
          const list = analysesPayload?.analyses || [];
          setResumes(resumesList || []);
          setAnalyses(list);
          if (list.length >= 2) {
            setCompareA(list[1]._id); // older
            setCompareB(list[0]._id); // newer
          }
        }
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, "Failed to load history."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleReAnalyze = async (resumeId) => {
    setError("");
    setBusyResumeId(resumeId);
    try {
      const result = await runResumeAnalysis(resumeId);
      toast.success("Fresh analysis completed!");
      navigate(`/analyses/${result.analysis._id}`);
    } catch (err) {
      const msg = extractErrorMessage(err, "Failed to run analysis.");
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyResumeId(null);
    }
  };

  const handleDeleteResume = async (resumeId) => {
    try {
      await deleteResumeById(resumeId);
      setResumes((prev) => prev.filter((r) => r._id !== resumeId));
      setAnalyses((prev) => prev.filter((a) => (a.resumeId?._id || a.resumeId) !== resumeId));
      toast.success("Resume and linked analyses deleted.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete resume."));
    }
  };

  const handleDeleteAnalysis = async (analysisId) => {
    try {
      await deleteAnalysisById(analysisId);
      setAnalyses((prev) => prev.filter((a) => a._id !== analysisId));
      toast.success("Analysis deleted.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete analysis."));
    }
  };

  const itemA = analyses.find((a) => a._id === compareA);
  const itemB = analyses.find((a) => a._id === compareB);
  const overallDelta = itemA && itemB ? (itemB.overallScore || 0) - (itemA.overallScore || 0) : null;

  return (
    <AppShell
      title="Resume History & Comparison"
      subtitle="Review past evaluations, compare improvements across revisions, and download reports."
    >
      <div className="space-y-8">
        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Compare Improvements Panel */}
        {analyses.length >= 2 && (
          <section className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
                  <GitCompare className="w-5 h-5 text-violetBrand-600 dark:text-violet-400" />
                  Compare Score Improvements
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Select a baseline analysis and a newer revision to measure progress.
                </p>
              </div>
              {overallDelta !== null && (
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    overallDelta > 0
                      ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                      : overallDelta < 0
                      ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                      : "bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-navy-700"
                  }`}
                >
                  Net Change: {overallDelta > 0 ? `+${overallDelta}` : overallDelta} pts
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Baseline (A)
                </label>
                <select
                  value={compareA}
                  onChange={(e) => setCompareA(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs font-medium"
                >
                  {analyses.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.resumeId?.originalFilename || "Resume"} — {a.overallScore}/100 (
                      {new Date(a.createdAt).toLocaleDateString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Revised (B)
                </label>
                <select
                  value={compareB}
                  onChange={(e) => setCompareB(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs font-medium"
                >
                  {analyses.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.resumeId?.originalFilename || "Resume"} — {a.overallScore}/100 (
                      {new Date(a.createdAt).toLocaleDateString()})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {itemA && itemB && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { key: "skillsRelevance", label: "Skills" },
                  { key: "projectsAndExperience", label: "Projects & Exp" },
                  { key: "educationAndQualifications", label: "Education" },
                  { key: "structureAndCompleteness", label: "Structure" },
                  { key: "keywordRelevance", label: "Keywords" },
                  { key: "readabilityAndLanguage", label: "Readability" },
                ].map((cat) => {
                  const valA = itemA.scoreBreakdown?.[cat.key] || 0;
                  const valB = itemB.scoreBreakdown?.[cat.key] || 0;
                  const delta = valB - valA;
                  return (
                    <div
                      key={cat.key}
                      className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 p-3"
                    >
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{cat.label}</div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-sm font-bold text-navy-900 dark:text-white">
                          {valA} &rarr; {valB}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            delta > 0
                              ? "text-emerald-600"
                              : delta < 0
                              ? "text-rose-500"
                              : "text-slate-400"
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {loading ? (
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-10 text-center text-sm text-slate-500">
            Loading history...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Uploaded Resumes */}
            <section className="space-y-4">
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Uploaded Resumes ({resumes.length})
              </h2>
              {resumes.length === 0 ? (
                <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No uploaded resumes yet. Visit the{" "}
                  <Link to="/analyzer" className="text-violetBrand-600 font-semibold">
                    Analyzer
                  </Link>{" "}
                  to upload one.
                </div>
              ) : (
                <div className="space-y-3">
                  {resumes.map((resume) => (
                    <div
                      key={resume._id}
                      className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-violetBrand-600 dark:text-violet-400 shrink-0" />
                          <span className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                            {resume.originalFilename}
                          </span>
                          <span className="shrink-0 uppercase text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
                            {resume.fileType}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>{(resume.fileSizeBytes / 1024).toFixed(1)} KB</span>
                          <span>•</span>
                          <span>{resume.parsedData?.technicalSkills?.length || 0} skills</span>
                          <span>•</span>
                          <span>{new Date(resume.createdAt).toLocaleDateString()}</span>
                        </p>
                      </div>

                      <div className="flex items-center justify-end gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyResumeId === resume._id}
                          onClick={() => handleReAnalyze(resume._id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg bg-navy-900 dark:bg-violetBrand-600 hover:bg-navy-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-violet-300 dark:text-white" />
                          {busyResumeId === resume._id ? "Running..." : "Analyze"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteResume(resume._id)}
                          aria-label="Delete resume"
                          className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Analysis Reports */}
            <section className="space-y-4">
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Analysis Reports ({analyses.length})
              </h2>
              {analyses.length === 0 ? (
                <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No analyses saved yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {analyses.map((item) => {
                    const tier = getScoreTier(item.overallScore || 0);
                    return (
                      <div
                        key={item._id}
                        className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-bold border ${tier.badgeClass}`}
                            >
                              {item.overallScore}/100
                            </span>
                            <span className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                              {item.resumeId?.originalFilename || "Resume"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(item.createdAt).toLocaleString()}
                            </span>
                            <span>•</span>
                            <span className="capitalize">{item.analysisSource}</span>
                            {item.tfidfMetrics && (
                              <>
                                <span>•</span>
                                <span>
                                  TF-IDF {Math.round((item.tfidfMetrics.cosineSimilarity || 0) * 100)}%
                                </span>
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              downloadAnalysisReport(item);
                              toast.success("Report downloaded.");
                            }}
                            title="Download report"
                            aria-label="Download report"
                            className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <Link
                            to={`/analyses/${item._id}`}
                            className="inline-flex items-center gap-1 px-3 py-2 min-h-[36px] rounded-lg bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 text-xs font-semibold transition-colors"
                          >
                            View
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteAnalysis(item._id)}
                            aria-label="Delete analysis"
                            className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
