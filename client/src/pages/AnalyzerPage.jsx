import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Sparkles } from "lucide-react";
import AppShell from "../components/AppShell";
import ResumeUploadCard from "../components/ResumeUploadCard";
import { fetchResumes, runResumeAnalysis, extractErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function AnalyzerPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [runningExisting, setRunningExisting] = useState(false);

  useEffect(() => {
    fetchResumes()
      .then((list) => {
        setResumes(list || []);
        if (list?.length > 0) {
          setSelectedResumeId(list[0]._id);
        }
      })
      .catch(() => {});
  }, []);

  const handleAnalyzeExisting = async (e) => {
    e.preventDefault();
    if (!selectedResumeId) return;

    if (jobDescription.trim().length > 0 && jobDescription.trim().length < 30) {
      toast.error("Optional job description must be at least 30 characters.");
      return;
    }

    setRunningExisting(true);
    try {
      const result = await runResumeAnalysis(selectedResumeId, {
        ...(jobDescription.trim().length >= 30
          ? { jobTitle: jobTitle.trim() || "Target Role", jobDescription: jobDescription.trim() }
          : {}),
      });
      toast.success("Analysis complete!");
      navigate(`/analyses/${result.analysis._id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Could not analyze resume."));
    } finally {
      setRunningExisting(false);
    }
  };

  return (
    <AppShell
      title="AI Resume Analyzer"
      subtitle="Upload a new PDF/DOCX resume or re-evaluate an existing upload against a target job description."
    >
      <div className="space-y-8">
        <ResumeUploadCard
          onAnalysisComplete={(analysis) => navigate(`/analyses/${analysis._id}`)}
        />

        {resumes.length > 0 && (
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-6 space-y-4">
            <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-violetBrand-600 dark:text-violet-400" />
              Re-Analyze a Previously Uploaded Resume
            </h2>

            <form onSubmit={handleAnalyzeExisting} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Select Resume
                  </label>
                  <select
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-sm"
                  >
                    {resumes.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.originalFilename} ({new Date(r.createdAt).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Optional Target Role
                  </label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g., Backend Engineer"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Optional Job Description
                </label>
                <textarea
                  rows={3}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Optional: paste a job description to generate an aligned match score alongside your analysis..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-sm"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={runningExisting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violetBrand-600 hover:bg-violetBrand-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  {runningExisting ? "Analyzing..." : "Run Fresh Analysis"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
