import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileText,
  BarChart3,
  Award,
  ArrowUpRight,
  Clock,
  Sparkles,
  Trash2,
  FilePenLine,
  Target,
  Compass,
  CheckCircle2,
  AlertCircle,
  Briefcase,
} from "lucide-react";
import AppShell from "../components/AppShell";
import ResumeUploadCard from "../components/ResumeUploadCard";
import { getScoreTier } from "../components/ScoreCharts";
import {
  fetchAnalyses,
  fetchResumes,
  deleteAnalysisById,
  extractErrorMessage,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([fetchAnalyses(), fetchResumes()])
      .then(([analysesData, resumesData]) => {
        if (active) {
          setAnalyses(analysesData.analyses || []);
          setResumes(resumesData || []);
        }
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, "Unable to load dashboard data."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleDeleteAnalysis = async (id) => {
    try {
      await deleteAnalysisById(id);
      setAnalyses((prev) => prev.filter((a) => a._id !== id));
      toast.success("Analysis deleted.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete analysis."));
    }
  };

  const { avgScore, bestScore, jobMatchCount, latestJobMatch, topSkills, missingSkills } =
    useMemo(() => {
      if (analyses.length === 0) {
        return {
          avgScore: null,
          bestScore: null,
          jobMatchCount: 0,
          latestJobMatch: null,
          topSkills: [],
          missingSkills: [],
        };
      }

      const avg = Math.round(
        analyses.reduce((sum, a) => sum + (a.overallScore || 0), 0) / analyses.length
      );
      const best = Math.max(...analyses.map((a) => a.overallScore || 0));

      let matchTotal = 0;
      let mostRecentMatch = null;
      const skillCounts = new Map();
      const missingCounts = new Map();

      analyses.forEach((a) => {
        const matches = Array.isArray(a.jobMatchResults) ? a.jobMatchResults : [];
        matchTotal += matches.length;
        if (!mostRecentMatch && matches.length > 0) {
          mostRecentMatch = {
            ...matches[matches.length - 1],
            analysisId: a._id,
            resumeName: a.resumeId?.originalFilename || "Resume",
          };
        }

        (a.skillAnalysis?.technicalSkills || []).forEach((s) => {
          skillCounts.set(s, (skillCounts.get(s) || 0) + 1);
        });
        (a.skillAnalysis?.missingRecommendedSkills || []).forEach((s) => {
          missingCounts.set(s, (missingCounts.get(s) || 0) + 1);
        });
      });

      const detected = [...skillCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([skill]) => skill);

      const missing = [...missingCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([skill]) => skill);

      return {
        avgScore: avg,
        bestScore: best,
        jobMatchCount: matchTotal,
        latestJobMatch: mostRecentMatch,
        topSkills: detected,
        missingSkills: missing,
      };
    }, [analyses]);

  return (
    <AppShell
      title={`Welcome back, ${user?.name?.split(" ")[0] || "there"}`}
      subtitle={
        user?.targetRole
          ? `Target Role: ${user.targetRole} • ${user.experienceLevel || ""}`
          : "Upload a resume, track ATS scores, analyze job alignment, and build tailored resumes."
      }
    >
      <div className="space-y-8">
        {/* Core User Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5 flex items-center gap-4">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Uploaded Resumes
              </p>
              <p className="text-2xl font-bold text-navy-900 dark:text-white">
                {loading ? "..." : resumes.length}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5 flex items-center gap-4">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-navy-900 dark:bg-navy-800 text-white flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-violet-300" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Average ATS Score
              </p>
              <p className="text-2xl font-bold text-navy-900 dark:text-white">
                {loading ? "..." : avgScore !== null ? `${avgScore} / 100` : "—"}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5 flex items-center gap-4">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Best ATS Score
              </p>
              <p className="text-2xl font-bold text-navy-900 dark:text-white">
                {loading ? "..." : bestScore !== null ? `${bestScore} / 100` : "—"}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5 flex items-center gap-4">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Job Matches Run
              </p>
              <p className="text-2xl font-bold text-navy-900 dark:text-white">
                {loading ? "..." : jobMatchCount}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/builder"
            className="group rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 p-5 hover:border-violetBrand-500 transition-colors flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 flex items-center justify-center">
                <FilePenLine className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-navy-900 dark:text-white truncate">
                  AI Resume Builder
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  5 templates & PDF export
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-violetBrand-600" />
          </Link>

          <Link
            to="/job-matcher"
            className="group rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 p-5 hover:border-violetBrand-500 transition-colors flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Target className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-navy-900 dark:text-white truncate">
                  Job Description Match
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  Check target role alignment
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-violetBrand-600" />
          </Link>

          <Link
            to="/skill-gap"
            className="group rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 p-5 hover:border-violetBrand-500 transition-colors flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Compass className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-navy-900 dark:text-white truncate">
                  Skill Gap Roadmap
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  Prioritized learning plan
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-violetBrand-600" />
          </Link>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <ResumeUploadCard
          onAnalysisComplete={(newAnalysis) => navigate(`/analyses/${newAnalysis._id}`)}
        />

        {/* Skills Analysis & Job Matching Snapshot */}
        {!loading && analyses.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Skills Profile Snapshot
                </h2>
                <Link
                  to="/skill-gap"
                  className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400 hover:underline flex items-center gap-1"
                >
                  Full Roadmap
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Top Verified Resume Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {topSkills.length > 0 ? (
                    topSkills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">No skills detected yet.</span>
                  )}
                </div>
              </div>

              {missingSkills.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-navy-800">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                    Recommended Skills to Strengthen
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {missingSkills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5 flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-violetBrand-600 dark:text-violet-400" />
                  Latest Job Match Alignment
                </h2>
                <Link
                  to="/job-matcher"
                  className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400 hover:underline flex items-center gap-1"
                >
                  Run Job Match
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {latestJobMatch ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 p-4">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-navy-900 dark:text-white truncate">
                        {latestJobMatch.jobTitle || "Target Role"}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        Evaluated with {latestJobMatch.resumeName}
                      </p>
                    </div>
                    <span className="shrink-0 px-3 py-1 rounded-full text-sm font-bold bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-700 dark:text-violet-300">
                      {latestJobMatch.matchScore}% Match
                    </span>
                  </div>

                  {latestJobMatch.missingSkills?.length > 0 && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-navy-900 dark:text-white">
                        Missing for role:
                      </span>{" "}
                      {latestJobMatch.missingSkills.slice(0, 5).join(", ")}
                    </p>
                  )}

                  <Link
                    to={`/analyses/${latestJobMatch.analysisId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-violetBrand-600 dark:text-violet-400 hover:underline"
                  >
                    Inspect full job match breakdown
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-navy-700 p-5 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Compare your resume against any target job description to uncover matched keywords and skill gaps.
                  </p>
                  <Link
                    to="/job-matcher"
                    className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violetBrand-600 hover:bg-violetBrand-700 text-white text-xs font-semibold transition-colors"
                  >
                    Compare With Job Description
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </section>
          </div>
        )}

        {/* Recent Reports */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">Recent Reports</h2>
            <Link
              to="/history"
              className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400 hover:underline flex items-center gap-1"
            >
              View all & compare ({analyses.length})
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-40 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 animate-pulse p-5"
                />
              ))}
            </div>
          ) : analyses.length === 0 ? (
            <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-10 text-center">
              <Sparkles className="w-8 h-8 text-violetBrand-500 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-navy-900 dark:text-white">
                No reports yet
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Upload a PDF or DOCX resume above to generate your first ATS score breakdown, skill audit, and improvement plan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {analyses.slice(0, 6).map((item) => {
                const tier = getScoreTier(item.overallScore || 0);
                const filename = item.resumeId?.originalFilename || "Resume";
                const atsRating = item.atsSuggestions?.atsCompatibility?.rating || "Moderate";

                return (
                  <div
                    key={item._id}
                    className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-5 flex flex-col justify-between hover:border-violetBrand-500/60 transition-colors shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3
                            className="text-sm font-bold text-navy-900 dark:text-white truncate"
                            title={filename}
                          >
                            {filename}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                            <Clock className="w-3.5 h-3.5" />
                            {new Date(item.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold border ${tier.badgeClass}`}
                        >
                          {item.overallScore}/100
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200 text-xs font-medium">
                          ATS: {atsRating}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-violetBrand-100/70 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 text-xs font-medium">
                          {item.skillAnalysis?.technicalSkills?.length || 0} Skills
                        </span>
                        {item.jobMatchResults?.length > 0 && (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                            {item.jobMatchResults.length} JD Match
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 dark:border-navy-800 flex items-center justify-between">
                      <Link
                        to={`/analyses/${item._id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-violetBrand-600 dark:text-violet-400 hover:underline"
                      >
                        Open Report
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnalysis(item._id)}
                        aria-label="Delete analysis"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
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
    </AppShell>
  );
}
