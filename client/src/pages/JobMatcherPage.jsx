import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Target, UploadCloud } from "lucide-react";
import AppShell from "../components/AppShell";
import JobMatchPanel from "../components/JobMatchPanel";
import { fetchAnalyses, extractErrorMessage } from "../services/api";

export default function JobMatcherPage() {
  const [analyses, setAnalyses] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAnalyses()
      .then((data) => {
        const list = data.analyses || [];
        setAnalyses(list);
        if (list.length > 0) setSelectedId(list[0]._id);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load analyses.")))
      .finally(() => setLoading(false));
  }, []);

  const selectedAnalysis = analyses.find((a) => a._id === selectedId);

  return (
    <AppShell
      title="Job Description Matcher"
      subtitle="Select any analyzed resume and compare it against target role descriptions."
    >
      {loading ? (
        <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-8 text-center text-sm text-slate-500">
          Loading your analyzed resumes...
        </div>
      ) : error ? (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      ) : analyses.length === 0 ? (
        <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-10 text-center space-y-3">
          <Target className="w-9 h-9 text-violetBrand-600 mx-auto" />
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            Upload & analyze a resume first
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Once you have at least one analyzed resume, you can compare it against unlimited job descriptions here.
          </p>
          <Link
            to="/analyzer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 dark:bg-violetBrand-600 text-white text-sm font-semibold"
          >
            <UploadCloud className="w-4 h-4" />
            Go to Resume Analyzer
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Active Resume Analysis
              </label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full max-w-full sm:w-96 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-base sm:text-sm font-medium"
              >
                {analyses.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.resumeId?.originalFilename || "Resume"} — Score {a.overallScore}/100 (
                    {new Date(a.createdAt).toLocaleDateString()})
                  </option>
                ))}
              </select>
            </div>
            <Link
              to={`/analyses/${selectedId}`}
              className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400 hover:underline"
            >
              Open Full Analysis Report &rarr;
            </Link>
          </div>

          {selectedAnalysis && (
            <JobMatchPanel
              analysisId={selectedAnalysis._id}
              existingMatches={selectedAnalysis.jobMatchResults || []}
              disclaimer="This match score estimates alignment between your resume text and the job description. It does not represent an actual company hiring decision."
              onMatchAdded={(updated) =>
                setAnalyses((prev) =>
                  prev.map((item) =>
                    item._id === updated._id
                      ? { ...item, jobMatchResults: updated.jobMatchResults }
                      : item
                  )
                )
              }
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
