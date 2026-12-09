import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, CheckSquare, Square, BookOpen, UploadCloud } from "lucide-react";
import AppShell from "../components/AppShell";
import { fetchAnalyses, extractErrorMessage } from "../services/api";

const STORAGE_KEY = "resumeiq_roadmap_progress";

export default function SkillGapPage() {
  const [analyses, setAnalyses] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  });

  useEffect(() => {
    fetchAnalyses()
      .then((data) => {
        const list = data.analyses || [];
        setAnalyses(list);
        if (list.length > 0) setSelectedId(list[0]._id);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load skill gap data.")))
      .finally(() => setLoading(false));
  }, []);

  const toggleSkillDone = (skill) => {
    const key = `${selectedId}:${skill}`;
    const next = { ...completed, [key]: !completed[key] };
    setCompleted(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const active = analyses.find((a) => a._id === selectedId);
  const roadmap = active?.skillGapRoadmap || [];

  return (
    <AppShell
      title="Skill Gap Analysis & Roadmap"
      subtitle="Identify high-impact missing skills, focused study topics, and concrete portfolio projects."
    >
      {loading ? (
        <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-8 text-center text-sm text-slate-500">
          Loading roadmap...
        </div>
      ) : error ? (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      ) : analyses.length === 0 ? (
        <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-10 text-center space-y-3">
          <Compass className="w-9 h-9 text-violetBrand-600 mx-auto" />
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            No resume analysis available yet
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Upload and analyze a resume to generate your personalized missing skills and learning roadmap.
          </p>
          <Link
            to="/analyzer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 dark:bg-violetBrand-600 text-white text-sm font-semibold"
          >
            <UploadCloud className="w-4 h-4" />
            Analyze a Resume
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Based on Analysis
              </label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full max-w-full sm:w-96 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-base sm:text-sm font-medium"
              >
                {analyses.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.resumeId?.originalFilename || "Resume"} ({a.overallScore}/100)
                  </option>
                ))}
              </select>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              Detected Technical Skills:{" "}
              <span className="font-bold text-navy-900 dark:text-white">
                {active?.skillAnalysis?.technicalSkills?.length || 0}
              </span>
            </div>
          </div>

          {roadmap.length === 0 ? (
            <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No missing core engineering skills flagged for this analysis! Run a fresh analysis or check{" "}
              <Link to="/job-matcher" className="text-violetBrand-600 font-semibold">
                Job Matcher
              </Link>{" "}
              for role-specific gaps.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {roadmap.map((item) => {
                const isDone = Boolean(completed[`${selectedId}:${item.skill}`]);
                return (
                  <div
                    key={item.skill}
                    className={`rounded-2xl border p-5 transition-colors ${
                      isDone
                        ? "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800"
                        : "bg-white dark:bg-navy-900 border-slate-200 dark:border-navy-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-navy-900 dark:text-white">
                            {item.skill}
                          </h3>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                              item.priority === "High"
                                ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                                : "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                            }`}
                          >
                            {item.priority} Priority
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
                          {item.reason}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleSkillDone(item.skill)}
                        aria-label={`Mark ${item.skill} complete`}
                        className="text-violetBrand-600 dark:text-violet-400 hover:opacity-80 shrink-0"
                      >
                        {isDone ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    {item.learningTopics?.length > 0 && (
                      <div className="mt-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                          <BookOpen className="w-3.5 h-3.5" />
                          Key Learning Topics
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {item.learningTopics.map((topic) => (
                            <span
                              key={topic}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs text-slate-700 dark:text-slate-200"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {item.actionStep && (
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-navy-800 text-xs text-slate-700 dark:text-slate-200">
                        <span className="font-semibold text-violetBrand-600 dark:text-violet-400">
                          Recommended Action:{" "}
                        </span>
                        {item.actionStep}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
