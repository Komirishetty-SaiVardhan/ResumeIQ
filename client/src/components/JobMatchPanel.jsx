import { useEffect, useState } from "react";
import { Briefcase, Target, CheckCircle2, XCircle, Sparkles, AlertCircle, Info } from "lucide-react";
import { runJobMatch, extractErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function JobMatchPanel({ analysisId, existingMatches = [], disclaimer, onMatchAdded }) {
  const toast = useToast();
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeMatch, setActiveMatch] = useState(existingMatches[0] || null);

  useEffect(() => {
    setActiveMatch(existingMatches[0] || null);
  }, [analysisId, existingMatches]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (jobDescription.trim().length < 30) {
      setError("Please paste at least 30 characters of the target job description.");
      return;
    }

    setLoading(true);
    try {
      const data = await runJobMatch(analysisId, {
        jobTitle: jobTitle.trim() || "Target Role",
        jobDescription: jobDescription.trim(),
      });
      setActiveMatch(data.jobMatch);
      toast.success(`Job match calculated (${data.jobMatch.matchScore}%).`);
      if (onMatchAdded) {
        onMatchAdded(data.analysis);
      }
    } catch (err) {
      const msg = extractErrorMessage(err, "Could not run job description matching.");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const totalTerms =
    (activeMatch?.matchingSkills?.length || 0) +
    (activeMatch?.missingSkills?.length || 0) +
    (activeMatch?.matchingKeywords?.length || 0) +
    (activeMatch?.missingKeywords?.length || 0);
  const matchedTerms =
    (activeMatch?.matchingSkills?.length || 0) + (activeMatch?.matchingKeywords?.length || 0);
  const keywordMatchPct = totalTerms > 0 ? Math.round((matchedTerms / totalTerms) * 100) : 0;

  return (
    <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-sm p-6 space-y-6">
      <div>
        <h2 className="text-lg font-bold text-navy-900 dark:text-white flex items-center gap-2">
          <Target className="w-5 h-5 text-violetBrand-600 dark:text-violet-400" />
          Job Description Matcher
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Compare your resume against any job description: Technical Skills (60%), Domain Keywords (30%), and Project Alignment (10%).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
            Target Job Title
          </label>
          <div className="relative">
            <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g., Full Stack Software Engineer"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-sm focus:outline-none focus:ring-2 focus:ring-violetBrand-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
            Job Description
          </label>
          <textarea
            rows={5}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job requirements, preferred tech stack, and responsibilities..."
            className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-sm focus:outline-none focus:ring-2 focus:ring-violetBrand-500"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violetBrand-600 hover:bg-violetBrand-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? "Calculating Match..." : "Match Against Job"}
          </button>
        </div>
      </form>

      {existingMatches.length > 1 && (
        <div className="pt-2 border-t border-slate-100 dark:border-navy-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
            Saved Job Comparisons
          </p>
          <div className="flex flex-wrap gap-2">
            {existingMatches.map((m, idx) => (
              <button
                key={m._id || idx}
                type="button"
                onClick={() => setActiveMatch(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  activeMatch?._id === m._id
                    ? "bg-navy-900 dark:bg-violetBrand-600 text-white border-navy-900 dark:border-violetBrand-600"
                    : "bg-slate-50 dark:bg-navy-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-navy-700 hover:bg-slate-100"
                }`}
              >
                {m.jobTitle} ({m.matchScore}%)
              </button>
            ))}
          </div>
        </div>
      )}

      {activeMatch && (
        <div className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-navy-800">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Match Result
              </span>
              <h3 className="text-base font-bold text-navy-900 dark:text-white">{activeMatch.jobTitle}</h3>
            </div>
            <div className="flex items-center gap-6">
              {typeof activeMatch.cosineSimilarity === "number" && (
                <div className="text-right">
                  <div className="text-xl font-bold text-navy-900 dark:text-white">
                    {Math.round(activeMatch.cosineSimilarity * 100)}%
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">TF-IDF Cosine</div>
                </div>
              )}
              <div className="text-right">
                <div className="text-xl font-bold text-navy-900 dark:text-white">
                  {keywordMatchPct}%
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Keyword Match</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-violetBrand-600 dark:text-violet-400">
                  {activeMatch.matchScore}%
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Weighted Alignment</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mb-2.5">
                <CheckCircle2 className="w-4 h-4" />
                Matching Skills ({activeMatch.matchingSkills?.length || 0})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {activeMatch.matchingSkills?.length > 0 ? (
                  activeMatch.matchingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">No direct technical skill overlap detected.</span>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1.5 mb-2.5">
                <XCircle className="w-4 h-4" />
                Missing Skills ({activeMatch.missingSkills?.length || 0})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {activeMatch.missingSkills?.length > 0 ? (
                  activeMatch.missingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">No missing cataloged skills detected.</span>
                )}
              </div>
            </div>
          </div>

          {(activeMatch.matchingKeywords?.length > 0 || activeMatch.missingKeywords?.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block mb-2">
                  Matching Domain Keywords
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeMatch.matchingKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
              <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block mb-2">
                  Missing Domain Keywords
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeMatch.missingKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeMatch.suggestions?.length > 0 && (
            <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-navy-900 dark:text-white mb-2">
                Tailoring Recommendations
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {activeMatch.suggestions.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {disclaimer && (
            <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Info className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
              <span>{disclaimer}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
