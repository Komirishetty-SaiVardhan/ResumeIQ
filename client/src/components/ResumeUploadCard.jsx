import { useState, useRef } from "react";
import {
  UploadCloud,
  FileText,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Target,
  ChevronDown,
} from "lucide-react";
import {
  uploadResumeFile,
  runResumeAnalysis,
  extractErrorMessage,
} from "../services/api";
import { useToast } from "../context/ToastContext";

export default function ResumeUploadCard({ onAnalysisComplete }) {
  const toast = useToast();
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [includeJd, setIncludeJd] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [statusStep, setStatusStep] = useState("idle"); // idle | uploading | analyzing | error
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const validateAndSelect = (file) => {
    setError("");
    if (!file) return;

    const name = file.name.toLowerCase();
    if (!name.endsWith(".pdf") && !name.endsWith(".docx")) {
      setError("Only PDF (.pdf) and Word (.docx) resumes are supported.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File exceeds the 5 MB size limit.");
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    validateAndSelect(e.dataTransfer?.files?.[0]);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setError("");

    if (includeJd && jobDescription.trim().length > 0 && jobDescription.trim().length < 30) {
      setError("Optional job description must be at least 30 characters long.");
      return;
    }

    setStatusStep("uploading");
    setUploadProgress(0);

    try {
      const resume = await uploadResumeFile(selectedFile, (evt) => {
        if (evt.total) {
          setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      });

      setStatusStep("analyzing");
      const result = await runResumeAnalysis(resume._id, {
        ...(includeJd && jobDescription.trim().length >= 30
          ? {
              jobTitle: jobTitle.trim() || "Target Role",
              jobDescription: jobDescription.trim(),
            }
          : {}),
      });

      setSelectedFile(null);
      setStatusStep("idle");
      setUploadProgress(0);
      toast.success("Resume analyzed successfully!");

      if (onAnalysisComplete) {
        onAnalysisComplete(result.analysis);
      }
    } catch (err) {
      setStatusStep("error");
      const msg = extractErrorMessage(err, "Failed to upload and analyze resume.");
      setError(msg);
      toast.error(msg);
    }
  };

  const isBusy = statusStep === "uploading" || statusStep === "analyzing";

  return (
    <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-sm p-4 sm:p-6 space-y-5">
      <div>
        <h2 className="text-base sm:text-lg font-bold text-navy-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 shrink-0 text-violetBrand-600 dark:text-violet-400" />
          <span>Upload & Analyze Resume</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Upload a PDF or DOCX resume (max 5 MB) for transparent rubric evaluation, ATS audit, and skill gap mapping.
        </p>
      </div>

      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isBusy) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragActive(false);
        }}
        onDrop={handleDrop}
        onClick={() => !isBusy && inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-5 sm:p-8 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-violetBrand-500 ${
          dragActive
            ? "border-violetBrand-500 bg-violetBrand-100/40 dark:bg-violetBrand-600/10"
            : "border-slate-300 dark:border-navy-700 hover:border-violetBrand-500 bg-slate-50/70 dark:bg-navy-950/60"
        } ${isBusy ? "opacity-60 pointer-events-none" : ""}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => validateAndSelect(e.target.files?.[0])}
        />

        <div className="mx-auto w-12 h-12 rounded-2xl bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 flex items-center justify-center mb-3">
          <UploadCloud className="w-6 h-6" />
        </div>

        {selectedFile ? (
          <div className="space-y-1 max-w-full overflow-hidden">
            <p className="text-sm font-semibold text-navy-900 dark:text-white flex items-center justify-center gap-2 break-all">
              <FileText className="w-4 h-4 shrink-0 text-violetBrand-600 dark:text-violet-400" />
              <span className="truncate max-w-full">{selectedFile.name}</span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {(selectedFile.size / 1024).toFixed(1)} KB — Ready to analyze (tap to replace)
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="text-sm font-semibold text-navy-900 dark:text-white">
              Drop your resume here, or{" "}
              <span className="text-violetBrand-600 dark:text-violet-400 underline-offset-2 underline">
                tap to browse
              </span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Supports text-based PDF and DOCX up to 5 MB
            </p>
          </div>
        )}
      </div>

      {/* Optional Job Description Toggle */}
      <div className="rounded-xl border border-slate-200 dark:border-navy-800 bg-slate-50/60 dark:bg-navy-950/40 overflow-hidden">
        <button
          type="button"
          onClick={() => setIncludeJd((v) => !v)}
          className="w-full px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2 text-left text-xs font-semibold text-navy-900 dark:text-slate-200"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Target className="w-4 h-4 shrink-0 text-violetBrand-600 dark:text-violet-400" />
            <span className="leading-snug">
              Optional: Include Target Job Description for Keyword Match
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${
              includeJd ? "rotate-180" : ""
            }`}
          />
        </button>

        {includeJd && (
          <div className="px-3.5 sm:px-4 pb-4 space-y-3 border-t border-slate-200 dark:border-navy-800 pt-3">
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Target Job Title (e.g., Full Stack Developer)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-violetBrand-500"
            />
            <textarea
              rows={4}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here (minimum 30 characters)..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-violetBrand-500"
            />
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isBusy && (
        <div className="rounded-xl bg-violetBrand-100/50 dark:bg-violetBrand-600/15 border border-violet-200 dark:border-violet-800 p-4">
          <div className="flex items-center justify-between text-sm font-medium text-navy-900 dark:text-white mb-2">
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full border-2 border-violetBrand-600 border-t-transparent animate-spin" />
              {statusStep === "uploading"
                ? `Uploading & extracting text... (${uploadProgress}%)`
                : "Running AI & rubric intelligence..."}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-white dark:bg-navy-800 overflow-hidden">
            <div
              className="h-full bg-violetBrand-600 transition-all duration-300"
              style={{ width: statusStep === "uploading" ? `${Math.max(15, uploadProgress)}%` : "92%" }}
            />
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
          <span>In-memory parsing — raw file bytes are never written to disk</span>
        </div>

        <button
          type="button"
          disabled={!selectedFile || isBusy}
          onClick={handleAnalyze}
          className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-navy-900 dark:bg-violetBrand-600 hover:bg-navy-800 dark:hover:bg-violetBrand-500 disabled:bg-slate-300 dark:disabled:bg-navy-800 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors shadow-sm shrink-0"
        >
          <Sparkles className="w-4 h-4 text-violet-300 dark:text-white" />
          {isBusy ? "Processing..." : "Analyze Resume"}
        </button>
      </div>
    </div>
  );
}
