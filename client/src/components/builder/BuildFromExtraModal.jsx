import { useState } from "react";
import { X, Sparkles, Layers } from "lucide-react";
import { TEMPLATE_CATALOG } from "./ResumePreviewSheet";
import { buildDraftFromExtraDetails, extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";

export default function BuildFromExtraModal({ open, onClose, resumes = [], onDraftBuilt }) {
  const toast = useToast();
  const [resumeId, setResumeId] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [template, setTemplate] = useState("jake-classic");
  const [extraSkills, setExtraSkills] = useState("");
  const [coursework, setCoursework] = useState("");
  const [languages, setLanguages] = useState("");
  const [customHeading, setCustomHeading] = useState("");
  const [customItems, setCustomItems] = useState("");
  const [extraDetails, setExtraDetails] = useState("");
  const [building, setBuilding] = useState(false);

  if (!open) return null;

  const parseCsv = (val) =>
    val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (extraDetails.trim().length < 15) {
      toast.error("Please enter at least 15 characters of extra details or highlights.");
      return;
    }

    setBuilding(true);
    try {
      const result = await buildDraftFromExtraDetails({
        resumeId: resumeId || undefined,
        targetRole: targetRole.trim(),
        template,
        extraDetails: extraDetails.trim(),
        extraSkills: parseCsv(extraSkills),
        coursework: parseCsv(coursework),
        languages: parseCsv(languages),
        customHeading: customHeading.trim(),
        customItems: customItems
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      });

      toast.success(`Resume built from your details (${result.source})!`);
      onDraftBuilt(result.draft);
      onClose();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Could not build resume from extra details."));
    } finally {
      setBuilding(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-violetBrand-600 dark:text-violet-400" />
              Build Resume Using Extra Details
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Build a tailored resume purely from new notes, coursework, hackathons, and projects — or merge them on top of an uploaded resume.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Base Uploaded Resume (Optional)
              </label>
              <select
                value={resumeId}
                onChange={(e) => setResumeId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
              >
                <option value="">None — build strictly from details below</option>
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    Merge with: {r.originalFilename}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Template
              </label>
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
              >
                {TEMPLATE_CATALOG.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.tag})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Target Role / Headline
              </label>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Backend Engineer Intern"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Extra Skills (comma-separated)
              </label>
              <input
                type="text"
                value={extraSkills}
                onChange={(e) => setExtraSkills(e.target.value)}
                placeholder="TypeScript, Docker, PostgreSQL, Redis"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Extra Projects, Experience, Leadership, Awards & Notes *
            </label>
            <textarea
              rows={5}
              required
              value={extraDetails}
              onChange={(e) => setExtraDetails(e.target.value)}
              placeholder={`Example:\n- Built an e-commerce microservice using Node.js, Redis, and Docker handling 400+ req/sec.\n- President of Coding Club (2024-2025), mentored 60+ juniors in DSA.\n- Finalist in Smart India Hackathon 2025.\n- Contact: github.com/myhandle | +91 9876543210`}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Relevant Coursework (comma-separated)
              </label>
              <input
                type="text"
                value={coursework}
                onChange={(e) => setCoursework(e.target.value)}
                placeholder="Data Structures, DBMS, OS, Computer Networks"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Spoken Languages (comma-separated)
              </label>
              <input
                type="text"
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                placeholder="English (Fluent), Telugu (Native), Hindi"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-navy-800 bg-slate-50/70 dark:bg-navy-950/50 p-3.5 space-y-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Optional Custom Section (e.g., Competitive Programming, Publications, Volunteering)
            </label>
            <input
              type="text"
              value={customHeading}
              onChange={(e) => setCustomHeading(e.target.value)}
              placeholder="Custom Section Heading (e.g., Competitive Programming)"
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
            />
            <textarea
              rows={2}
              value={customItems}
              onChange={(e) => setCustomItems(e.target.value)}
              placeholder="One item per line (e.g., Solved 350+ problems on LeetCode; Knight badge)"
              className="w-full p-2 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={building}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-violetBrand-600 hover:bg-violetBrand-500 disabled:opacity-60 text-white text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {building ? "Building Resume..." : "Build Into Studio"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
