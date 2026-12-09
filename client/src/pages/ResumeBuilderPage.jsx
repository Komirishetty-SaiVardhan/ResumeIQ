import { useEffect, useMemo, useState } from "react";
import {
  Save,
  Printer,
  Plus,
  Trash2,
  Sparkles,
  FilePlus2,
  Import,
  LayoutTemplate,
  Wand2,
  Target,
  ShieldCheck,
  ArrowUp,
  ArrowDown,
  Download,
  Copy,
  BookOpen,
  Layers,
} from "lucide-react";
import AppShell from "../components/AppShell";
import ResumePreviewSheet, { TEMPLATE_CATALOG } from "../components/builder/ResumePreviewSheet";
import BuildFromExtraModal from "../components/builder/BuildFromExtraModal";
import {
  ACTION_VERB_CATEGORIES,
  RESUME_PRESETS,
  downloadDraftAsText,
} from "../utils/builderPresets";
import {
  fetchDrafts,
  createDraft,
  updateDraft,
  deleteDraft,
  enhanceBulletText,
  generateDraftSummary,
  evaluateBuilderDraft,
  fetchResumes,
  extractErrorMessage,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const DEFAULT_ORDER = [
  "summary",
  "skills",
  "experience",
  "projects",
  "education",
  "coursework",
  "leadership",
  "certifications",
  "achievements",
  "languages",
  "customSections",
];

function createEmptyDraft(user) {
  return {
    title: "Software Engineer Resume",
    template: "jake-classic",
    design: {
      accentColor: "navy",
      density: "standard",
      sectionOrder: DEFAULT_ORDER,
    },
    contact: {
      fullName: user?.name || "",
      headline: user?.targetRole || "Software Engineer",
      email: user?.email || "",
      phone: "",
      location: "",
      linkedin: "",
      github: "",
      portfolio: "",
    },
    summary: "",
    skills: [],
    experience: [],
    projects: [{ name: "", techStack: "", link: "", bullets: [""] }],
    education: [{ degree: "", institution: "", duration: "", grade: "" }],
    certifications: [],
    achievements: [],
    coursework: [],
    languages: [],
    leadership: [],
    customSections: [],
  };
}

const ACCENT_SWATCHES = [
  { id: "navy", label: "Navy", color: "bg-[#0B132B]" },
  { id: "violet", label: "Violet", color: "bg-[#6D28D9]" },
  { id: "emerald", label: "Emerald", color: "bg-[#047857]" },
  { id: "royal", label: "Royal", color: "bg-[#1D4ED8]" },
  { id: "slate", label: "Slate", color: "bg-slate-700" },
];

export default function ResumeBuilderPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [drafts, setDrafts] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [activeDraftId, setActiveDraftId] = useState(null);
  const [draft, setDraft] = useState(() => createEmptyDraft(user));
  const [skillInput, setSkillInput] = useState("");
  const [activeTab, setActiveTab] = useState("contact");
  const [mobilePane, setMobilePane] = useState("editor");
  const [saving, setSaving] = useState(false);
  const [polishingKey, setPolishingKey] = useState("");
  const [generatingSummary, setGeneratingSummary] = useState(false);

  // Builder Tools State
  const [toolJobTitle, setToolJobTitle] = useState("");
  const [toolJobDesc, setToolJobDesc] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);
  const [extraModalOpen, setExtraModalOpen] = useState(false);

  useEffect(() => {
    Promise.all([fetchDrafts(), fetchResumes()])
      .then(([draftList, resumeList]) => {
        setDrafts(draftList || []);
        setResumes(resumeList || []);
        if (draftList?.length > 0) {
          setActiveDraftId(draftList[0]._id);
          setDraft({
            ...createEmptyDraft(user),
            ...draftList[0],
            design: {
              accentColor: draftList[0].design?.accentColor || "navy",
              density: draftList[0].design?.density || "standard",
              sectionOrder:
                draftList[0].design?.sectionOrder?.length > 0
                  ? draftList[0].design.sectionOrder
                  : DEFAULT_ORDER,
            },
          });
        }
      })
      .catch(() => {});
  }, [user]);

  const liveWordCount = useMemo(() => {
    const parts = [
      draft.summary || "",
      ...(draft.skills || []),
      ...(draft.experience || []).flatMap((e) => [e.role, e.company, ...(e.bullets || [])]),
      ...(draft.projects || []).flatMap((p) => [p.name, p.techStack, ...(p.bullets || [])]),
      ...(draft.education || []).map((ed) => `${ed.degree} ${ed.institution}`),
      ...(draft.certifications || []),
      ...(draft.achievements || []),
      ...(draft.coursework || []),
      ...(draft.languages || []),
      ...(draft.leadership || []).map((l) => `${l.role} ${l.organization} ${l.description}`),
      ...(draft.customSections || []).flatMap((s) => [s.heading, ...(s.items || [])]),
    ]
      .join(" ")
      .trim();
    return parts ? parts.split(/\s+/).filter(Boolean).length : 0;
  }, [draft]);

  const cleanPayload = () => ({
    title: draft.title || "Untitled Resume",
    template: draft.template || "jake-classic",
    design: {
      accentColor: draft.design?.accentColor || "navy",
      density: draft.design?.density || "standard",
      sectionOrder: draft.design?.sectionOrder || DEFAULT_ORDER,
    },
    contact: draft.contact,
    summary: draft.summary || "",
    skills: draft.skills || [],
    experience: (draft.experience || []).map((e) => ({
      ...e,
      bullets: (e.bullets || []).filter((b) => b.trim().length > 0),
    })),
    projects: (draft.projects || []).map((p) => ({
      ...p,
      bullets: (p.bullets || []).filter((b) => b.trim().length > 0),
    })),
    education: draft.education || [],
    certifications: (draft.certifications || []).filter((c) => c.trim().length > 0),
    achievements: (draft.achievements || []).filter((a) => a.trim().length > 0),
    coursework: (draft.coursework || []).filter((c) => c.trim().length > 0),
    languages: (draft.languages || []).filter((l) => l.trim().length > 0),
    leadership: (draft.leadership || []).filter(
      (l) => l.role?.trim() || l.organization?.trim() || l.description?.trim()
    ),
    customSections: (draft.customSections || [])
      .filter((s) => s.heading?.trim())
      .map((s) => ({
        heading: s.heading.trim(),
        items: (s.items || []).filter((i) => i.trim().length > 0),
      })),
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = cleanPayload();
      if (activeDraftId) {
        const updated = await updateDraft(activeDraftId, payload);
        setDrafts((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
        setDraft(updated);
        toast.success("Resume draft saved.");
      } else {
        const created = await createDraft(payload);
        setDrafts((prev) => [created, ...prev]);
        setActiveDraftId(created._id);
        setDraft(created);
        toast.success("New resume draft created.");
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save resume draft."));
    } finally {
      setSaving(false);
    }
  };

  const handleNewDraft = () => {
    setActiveDraftId(null);
    setEvaluationResult(null);
    setDraft(createEmptyDraft(user));
    toast.info("Started a fresh draft.");
  };

  const handleLoadPreset = (presetKey) => {
    const preset = RESUME_PRESETS[presetKey];
    if (!preset) return;
    setActiveDraftId(null);
    setEvaluationResult(null);
    setDraft({
      ...createEmptyDraft(user),
      ...preset,
    });
    toast.info(`Loaded ${preset.label}. Replace sample fields with your own details.`);
  };

  const handleDeleteDraft = async () => {
    if (!activeDraftId) return;
    try {
      await deleteDraft(activeDraftId);
      const remaining = drafts.filter((d) => d._id !== activeDraftId);
      setDrafts(remaining);
      if (remaining.length > 0) {
        setActiveDraftId(remaining[0]._id);
        setDraft(remaining[0]);
      } else {
        setActiveDraftId(null);
        setDraft(createEmptyDraft(user));
      }
      toast.success("Draft deleted.");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete draft."));
    }
  };

  const handleImportResume = (resumeId) => {
    const source = resumes.find((r) => r._id === resumeId);
    if (!source) return;
    const p = source.parsedData || {};
    const baseEmpty = createEmptyDraft(user);

    setActiveDraftId(null);
    setEvaluationResult(null);
    setDraft({
      ...baseEmpty,
      title: source.originalFilename.replace(/\.[^.]+$/, ""),
      contact: {
        ...baseEmpty.contact,
        fullName: p.fullName || baseEmpty.contact.fullName,
        email: p.email || baseEmpty.contact.email,
        phone: p.phone || baseEmpty.contact.phone,
      },
      skills: p.technicalSkills || [],
      experience:
        p.workExperience?.length > 0
          ? [
              {
                role: "Experience",
                company: "",
                duration: "",
                location: "",
                bullets: p.workExperience.slice(0, 6),
              },
            ]
          : [],
      projects:
        p.projects?.length > 0
          ? [
              {
                name: "Projects",
                techStack: "",
                link: "",
                bullets: p.projects.slice(0, 6),
              },
            ]
          : [],
      education:
        p.education?.length > 0
          ? p.education.slice(0, 3).map((line) => ({
              degree: line,
              institution: "",
              duration: "",
              grade: "",
            }))
          : [],
      certifications: p.certifications || [],
      achievements: p.achievements || [],
    });
    toast.success(`Imported parsed content from ${source.originalFilename}.`);
  };

  const handlePolishBullet = async (section, entryIdx, bulletIdx, currentText) => {
    if (!currentText || currentText.trim().length < 8) {
      toast.error("Write at least 8 characters before polishing.");
      return;
    }
    const key = `${section}-${entryIdx}-${bulletIdx}`;
    setPolishingKey(key);
    try {
      const res = await enhanceBulletText({
        bullet: currentText,
        role: draft.contact?.headline || user?.targetRole || "",
      });
      setDraft((prev) => {
        const list = [...prev[section]];
        const bullets = [...list[entryIdx].bullets];
        bullets[bulletIdx] = res.improvedBullet;
        list[entryIdx] = { ...list[entryIdx], bullets };
        return { ...prev, [section]: list };
      });
      toast.success(`Bullet polished (${res.source}).`);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to polish bullet."));
    } finally {
      setPolishingKey("");
    }
  };

  const handleGenerateSummary = async () => {
    setGeneratingSummary(true);
    try {
      const res = await generateDraftSummary({
        headline: draft.contact?.headline || user?.targetRole || "",
        skills: draft.skills || [],
        experienceHighlights: (draft.experience || [])
          .filter((e) => e.role || e.company)
          .map((e) => `${e.role} at ${e.company}`.trim()),
        projectHighlights: (draft.projects || [])
          .filter((p) => p.name)
          .map((p) => `${p.name} (${p.techStack || "project"})`),
      });
      setDraft((prev) => ({ ...prev, summary: res.summary }));
      toast.success(`Summary generated (${res.source}).`);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to generate summary."));
    } finally {
      setGeneratingSummary(false);
    }
  };

  const handleEvaluateDraft = async () => {
    if (toolJobDesc.trim().length > 0 && toolJobDesc.trim().length < 30) {
      toast.error("Job description must be at least 30 characters if entered.");
      return;
    }
    setEvaluating(true);
    try {
      const data = await evaluateBuilderDraft({
        draft: cleanPayload(),
        jobTitle: toolJobTitle.trim(),
        jobDescription: toolJobDesc.trim(),
      });
      setEvaluationResult(data);
      toast.success(`Draft scored ${data.analysis.overallScore}/100.`);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to evaluate draft."));
    } finally {
      setEvaluating(false);
    }
  };

  const addSkill = (skillName) => {
    const tokens = (skillName || skillInput)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;
    setDraft((prev) => ({
      ...prev,
      skills: Array.from(new Set([...(prev.skills || []), ...tokens])),
    }));
    if (!skillName) setSkillInput("");
  };

  const moveSection = (index, direction) => {
    const order = [...(draft.design?.sectionOrder || DEFAULT_ORDER)];
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    [order[index], order[target]] = [order[target], order[index]];
    setDraft((prev) => ({
      ...prev,
      design: { ...prev.design, sectionOrder: order },
    }));
  };

  const handleSelectTemplate = (templateId) => {
    const nextOrder =
      templateId === "compact-fresher"
        ? ["education", "skills", "projects", "experience", "certifications", "achievements", "summary"]
        : DEFAULT_ORDER;
    setDraft((prev) => ({
      ...prev,
      template: templateId,
      design: {
        ...prev.design,
        sectionOrder: nextOrder,
      },
    }));
  };

  const contact = draft.contact || {};

  return (
    <AppShell
      title="AI Resume Builder Studio"
      subtitle="5 recruiter-ready templates, live ATS rubric audit, JD keyword tailor, and vector PDF export."
    >
      {/* Top Studio Bar */}
      <div className="no-print mb-5 sm:mb-6 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {drafts.length > 0 && (
            <select
              value={activeDraftId || ""}
              onChange={(e) => {
                const chosen = drafts.find((d) => d._id === e.target.value);
                if (chosen) {
                  setActiveDraftId(chosen._id);
                  setDraft(chosen);
                  setEvaluationResult(null);
                }
              }}
              className="w-full sm:w-auto max-w-full px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs font-semibold"
            >
              {drafts.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleNewDraft}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-navy-800"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            New Blank
          </button>

          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) handleLoadPreset(e.target.value);
              e.target.value = "";
            }}
            className="w-full sm:w-auto max-w-full px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs font-medium"
          >
            <option value="">Load Starter Preset...</option>
            {Object.entries(RESUME_PRESETS).map(([key, preset]) => (
              <option key={key} value={key}>
                {preset.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setExtraModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 text-xs font-semibold hover:opacity-90"
          >
            <Layers className="w-3.5 h-3.5" />
            Build with Extra Details
          </button>

          {resumes.length > 0 && (
            <div className="inline-flex items-center gap-1.5 w-full sm:w-auto max-w-full">
              <Import className="w-3.5 h-3.5 shrink-0 text-violetBrand-600 dark:text-violet-400" />
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) handleImportResume(e.target.value);
                  e.target.value = "";
                }}
                className="w-full sm:w-auto max-w-full px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs font-medium"
              >
                <option value="">Import Uploaded Resume...</option>
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.originalFilename}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          {activeDraftId && (
            <button
              type="button"
              onClick={handleDeleteDraft}
              className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              aria-label="Delete draft"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              downloadDraftAsText(draft);
              toast.success("Downloaded plain-text resume (.txt).");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            .TXT
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-xl bg-navy-900 dark:bg-navy-800 hover:bg-navy-800 text-white text-xs font-semibold"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Save"}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-xl bg-violetBrand-600 hover:bg-violetBrand-500 text-white text-xs font-semibold shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Pane Switcher */}
      <div className="no-print xl:hidden mb-4 grid grid-cols-2 gap-2 p-1 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800">
        <button
          type="button"
          onClick={() => setMobilePane("editor")}
          className={`py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
            mobilePane === "editor"
              ? "bg-navy-900 dark:bg-violetBrand-600 text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          Resume Editor
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("preview")}
          className={`py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
            mobilePane === "preview"
              ? "bg-navy-900 dark:bg-violetBrand-600 text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          Live Preview ({liveWordCount}w)
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Studio Editor & Tools */}
        <div
          className={`no-print min-w-0 xl:col-span-5 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 space-y-5 ${
            mobilePane === "preview" ? "hidden xl:block" : "block"
          }`}
        >
          <div className="flex items-center justify-between gap-2 min-w-0">
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Draft Title"
              className="min-w-0 flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-base sm:text-sm font-semibold"
            />
            <span className="shrink-0 text-[11px] font-semibold px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
              {liveWordCount} words
            </span>
          </div>

          {/* Primary Navigation Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-navy-800 pb-3">
            {[
              { id: "contact", label: "Contact" },
              { id: "summary", label: "Summary & Skills" },
              { id: "experience", label: "Experience" },
              { id: "projects", label: "Projects" },
              { id: "education", label: "Edu & Extras" },
              { id: "extra", label: "Coursework & Custom" },
              { id: "design", label: "Templates & Layout", icon: LayoutTemplate },
              { id: "tools", label: "AI & ATS Tools", icon: Wand2 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    activeTab === tab.id
                      ? "bg-navy-900 dark:bg-violetBrand-600 text-white"
                      : "bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-navy-700"
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Contact Tab */}
          {activeTab === "contact" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: "fullName", label: "Full Name", placeholder: "Sai Vardhan" },
                { key: "headline", label: "Target Headline", placeholder: "Full Stack Engineer" },
                { key: "email", label: "Email", placeholder: "you@example.com" },
                { key: "phone", label: "Phone", placeholder: "+91 9876543210" },
                { key: "location", label: "Location", placeholder: "Hyderabad, India" },
                { key: "github", label: "GitHub URL", placeholder: "github.com/username" },
                { key: "linkedin", label: "LinkedIn URL", placeholder: "linkedin.com/in/username" },
                { key: "portfolio", label: "Portfolio", placeholder: "yourportfolio.dev" },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={contact[field.key] || ""}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, [field.key]: e.target.value },
                      }))
                    }
                    placeholder={field.placeholder}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Summary & Skills Tab */}
          {activeTab === "summary" && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Professional Summary
                  </label>
                  <button
                    type="button"
                    disabled={generatingSummary}
                    onClick={handleGenerateSummary}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 text-[11px] font-semibold hover:opacity-85"
                  >
                    <Sparkles className="w-3 h-3" />
                    {generatingSummary ? "Generating..." : "AI Draft Summary"}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={draft.summary || ""}
                  onChange={(e) => setDraft((prev) => ({ ...prev, summary: e.target.value }))}
                  placeholder="2-3 concise lines highlighting your target role, core stack, and strongest outcomes..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Technical Skills (comma-separated)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                    placeholder="React, TypeScript, Node.js, Docker"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => addSkill()}
                    className="px-3.5 py-2 rounded-xl bg-violetBrand-600 text-white text-xs font-semibold"
                  >
                    Add
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {(draft.skills || []).map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            skills: prev.skills.filter((item) => item !== s),
                          }))
                        }
                        className="text-slate-400 hover:text-rose-500"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Experience / Projects Tabs */}
          {(activeTab === "experience" || activeTab === "projects") && (
            <div className="space-y-4">
              {(draft[activeTab] || []).map((entry, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/50 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy-900 dark:text-white">
                      {activeTab === "experience" ? `Experience #${idx + 1}` : `Project #${idx + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          [activeTab]: prev[activeTab].filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs text-rose-500 hover:underline"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={activeTab === "experience" ? entry.role : entry.name}
                      onChange={(e) => {
                        const field = activeTab === "experience" ? "role" : "name";
                        setDraft((prev) => {
                          const next = [...prev[activeTab]];
                          next[idx] = { ...next[idx], [field]: e.target.value };
                          return { ...prev, [activeTab]: next };
                        });
                      }}
                      placeholder={activeTab === "experience" ? "Role Title" : "Project Name"}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                    />
                    <input
                      type="text"
                      value={activeTab === "experience" ? entry.company : entry.techStack}
                      onChange={(e) => {
                        const field = activeTab === "experience" ? "company" : "techStack";
                        setDraft((prev) => {
                          const next = [...prev[activeTab]];
                          next[idx] = { ...next[idx], [field]: e.target.value };
                          return { ...prev, [activeTab]: next };
                        });
                      }}
                      placeholder={activeTab === "experience" ? "Company" : "Tech Stack (React, Node.js)"}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                    />
                    <input
                      type="text"
                      value={activeTab === "experience" ? entry.duration : entry.link}
                      onChange={(e) => {
                        const field = activeTab === "experience" ? "duration" : "link";
                        setDraft((prev) => {
                          const next = [...prev[activeTab]];
                          next[idx] = { ...next[idx], [field]: e.target.value };
                          return { ...prev, [activeTab]: next };
                        });
                      }}
                      placeholder={activeTab === "experience" ? "May 2025 – Aug 2025" : "GitHub / Live URL"}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                    />
                    {activeTab === "experience" && (
                      <input
                        type="text"
                        value={entry.location || ""}
                        onChange={(e) =>
                          setDraft((prev) => {
                            const next = [...prev.experience];
                            next[idx] = { ...next[idx], location: e.target.value };
                            return { ...prev, experience: next };
                          })
                        }
                        placeholder="Location / Remote"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    {(entry.bullets || []).map((b, bIdx) => (
                      <div key={bIdx} className="flex gap-1.5 items-start">
                        <textarea
                          rows={2}
                          value={b}
                          onChange={(e) =>
                            setDraft((prev) => {
                              const next = [...prev[activeTab]];
                              const bullets = [...next[idx].bullets];
                              bullets[bIdx] = e.target.value;
                              next[idx] = { ...next[idx], bullets };
                              return { ...prev, [activeTab]: next };
                            })
                          }
                          placeholder="Action verb + what you built + measurable impact..."
                          className="flex-1 p-2 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                        />
                        <button
                          type="button"
                          title="AI Polish Bullet"
                          disabled={polishingKey === `${activeTab}-${idx}-${bIdx}`}
                          onClick={() => handlePolishBullet(activeTab, idx, bIdx, b)}
                          className="p-2 rounded-lg bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 hover:opacity-80 shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => {
                          const next = [...prev[activeTab]];
                          next[idx] = { ...next[idx], bullets: [...(next[idx].bullets || []), ""] };
                          return { ...prev, [activeTab]: next };
                        })
                      }
                      className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Bullet
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    [activeTab]: [
                      ...(prev[activeTab] || []),
                      activeTab === "experience"
                        ? { role: "", company: "", duration: "", location: "", bullets: [""] }
                        : { name: "", techStack: "", link: "", bullets: [""] },
                    ],
                  }))
                }
                className="w-full py-2 rounded-xl border border-dashed border-slate-300 dark:border-navy-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-violetBrand-500 flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Add {activeTab === "experience" ? "Experience" : "Project"}
              </button>
            </div>
          )}

          {/* Education & Extras Tab */}
          {activeTab === "education" && (
            <div className="space-y-4">
              {(draft.education || []).map((edu, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/50 grid grid-cols-1 sm:grid-cols-2 gap-2"
                >
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) =>
                      setDraft((prev) => {
                        const next = [...prev.education];
                        next[idx] = { ...next[idx], degree: e.target.value };
                        return { ...prev, education: next };
                      })
                    }
                    placeholder="Degree (e.g., B.Tech in IT)"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                  />
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) =>
                      setDraft((prev) => {
                        const next = [...prev.education];
                        next[idx] = { ...next[idx], institution: e.target.value };
                        return { ...prev, education: next };
                      })
                    }
                    placeholder="University / Institute"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                  />
                  <input
                    type="text"
                    value={edu.duration}
                    onChange={(e) =>
                      setDraft((prev) => {
                        const next = [...prev.education];
                        next[idx] = { ...next[idx], duration: e.target.value };
                        return { ...prev, education: next };
                      })
                    }
                    placeholder="2022 – 2026"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                  />
                  <input
                    type="text"
                    value={edu.grade}
                    onChange={(e) =>
                      setDraft((prev) => {
                        const next = [...prev.education];
                        next[idx] = { ...next[idx], grade: e.target.value };
                        return { ...prev, education: next };
                      })
                    }
                    placeholder="CGPA / GPA (e.g., 8.9/10)"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                  />
                </div>
              ))}

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Certifications (one per line)
                </label>
                <textarea
                  rows={3}
                  value={(draft.certifications || []).join("\n")}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      certifications: e.target.value.split("\n"),
                    }))
                  }
                  placeholder="AWS Certified Cloud Practitioner"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Achievements (one per line)
                </label>
                <textarea
                  rows={3}
                  value={(draft.achievements || []).join("\n")}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      achievements: e.target.value.split("\n"),
                    }))
                  }
                  placeholder="Winner, Smart India Hackathon 2025"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
                />
              </div>
            </div>
          )}

          {/* Coursework, Languages, Leadership & Custom Sections Tab */}
          {activeTab === "extra" && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Relevant Coursework (comma-separated)
                </label>
                <input
                  type="text"
                  value={(draft.coursework || []).join(", ")}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      coursework: e.target.value.split(",").map((s) => s.trim()),
                    }))
                  }
                  placeholder="Data Structures & Algorithms, DBMS, Operating Systems, Computer Networks"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Languages (comma-separated)
                </label>
                <input
                  type="text"
                  value={(draft.languages || []).join(", ")}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      languages: e.target.value.split(",").map((s) => s.trim()),
                    }))
                  }
                  placeholder="English (Fluent), Hindi (Native)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-xs"
                />
              </div>

              {/* Leadership & Extracurriculars */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Leadership, Volunteering & Hackathons
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        leadership: [
                          ...(prev.leadership || []),
                          { role: "", organization: "", duration: "", description: "" },
                        ],
                      }))
                    }
                    className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Role
                  </button>
                </div>

                {(draft.leadership || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/50 space-y-2"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold text-navy-900 dark:text-white">
                        Entry #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            leadership: prev.leadership.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-[11px] text-rose-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={item.role}
                        onChange={(e) =>
                          setDraft((prev) => {
                            const next = [...prev.leadership];
                            next[idx] = { ...next[idx], role: e.target.value };
                            return { ...prev, leadership: next };
                          })
                        }
                        placeholder="Role (e.g., Technical Lead)"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                      />
                      <input
                        type="text"
                        value={item.organization}
                        onChange={(e) =>
                          setDraft((prev) => {
                            const next = [...prev.leadership];
                            next[idx] = { ...next[idx], organization: e.target.value };
                            return { ...prev, leadership: next };
                          })
                        }
                        placeholder="Club / Organization"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                      />
                      <input
                        type="text"
                        value={item.duration}
                        onChange={(e) =>
                          setDraft((prev) => {
                            const next = [...prev.leadership];
                            next[idx] = { ...next[idx], duration: e.target.value };
                            return { ...prev, leadership: next };
                          })
                        }
                        placeholder="2024 – 2025"
                        className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) =>
                        setDraft((prev) => {
                          const next = [...prev.leadership];
                          next[idx] = { ...next[idx], description: e.target.value };
                          return { ...prev, leadership: next };
                        })
                      }
                      placeholder="Impact or responsibilities..."
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                    />
                  </div>
                ))}
              </div>

              {/* Custom Sections */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Custom Sections (Research, Competitive Coding, etc.)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        customSections: [
                          ...(prev.customSections || []),
                          { heading: "", items: [] },
                        ],
                      }))
                    }
                    className="text-xs font-semibold text-violetBrand-600 dark:text-violet-400 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Custom Section
                  </button>
                </div>

                {(draft.customSections || []).map((sec, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/50 space-y-2"
                  >
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={sec.heading}
                        onChange={(e) =>
                          setDraft((prev) => {
                            const next = [...prev.customSections];
                            next[idx] = { ...next[idx], heading: e.target.value };
                            return { ...prev, customSections: next };
                          })
                        }
                        placeholder="Section Heading (e.g., Competitive Programming)"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            customSections: prev.customSections.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-[11px] text-rose-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={(sec.items || []).join("\n")}
                      onChange={(e) =>
                        setDraft((prev) => {
                          const next = [...prev.customSections];
                          next[idx] = { ...next[idx], items: e.target.value.split("\n") };
                          return { ...prev, customSections: next };
                        })
                      }
                      placeholder="One bullet per line..."
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Templates & Layout Tab */}
          {activeTab === "design" && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Professional Templates (5)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TEMPLATE_CATALOG.map((tpl) => {
                    const active = draft.template === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl.id)}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          active
                            ? "border-violetBrand-600 bg-violetBrand-100/60 dark:bg-violetBrand-600/20"
                            : "border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-navy-900 dark:text-white">
                            {tpl.name}
                          </span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
                            {tpl.tag}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {tpl.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Accent Color
                  </label>
                  <div className="flex items-center gap-2">
                    {ACCENT_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        title={sw.label}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            design: { ...prev.design, accentColor: sw.id },
                          }))
                        }
                        className={`w-7 h-7 rounded-full ${sw.color} ${
                          (draft.design?.accentColor || "navy") === sw.id
                            ? "ring-2 ring-offset-2 ring-violetBrand-600"
                            : ""
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Spacing Density
                  </label>
                  <div className="flex gap-1.5">
                    {["compact", "standard", "comfortable"].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            design: { ...prev.design, density: d },
                          }))
                        }
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize border ${
                          (draft.design?.density || "standard") === d
                            ? "border-violetBrand-600 bg-violetBrand-100/70 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300"
                            : "border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Section Order
                </label>
                <div className="space-y-1.5">
                  {(draft.design?.sectionOrder || DEFAULT_ORDER).map((sec, idx, arr) => (
                    <div
                      key={sec}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 text-xs"
                    >
                      <span className="capitalize font-medium text-navy-900 dark:text-white">
                        {sec}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-navy-800 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === arr.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-navy-800 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* AI & ATS Builder Tools Tab */}
          {activeTab === "tools" && (
            <div className="space-y-5">
              {/* Live Draft ATS + JD Evaluator */}
              <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/50 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-violetBrand-600 dark:text-violet-400" />
                  Live Draft ATS Audit & JD Keyword Tailor
                </h3>
                <input
                  type="text"
                  value={toolJobTitle}
                  onChange={(e) => setToolJobTitle(e.target.value)}
                  placeholder="Optional Target Job Title (e.g., Full Stack Developer)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                />
                <textarea
                  rows={3}
                  value={toolJobDesc}
                  onChange={(e) => setToolJobDesc(e.target.value)}
                  placeholder="Optional: paste a job description (min 30 chars) to check missing skills & TF-IDF match..."
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs"
                />
                <button
                  type="button"
                  disabled={evaluating}
                  onClick={handleEvaluateDraft}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-navy-900 dark:bg-violetBrand-600 hover:bg-navy-800 text-white text-xs font-semibold"
                >
                  <Target className="w-3.5 h-3.5" />
                  {evaluating ? "Evaluating Draft..." : "Audit Draft Score"}
                </button>

                {evaluationResult && (
                  <div className="pt-3 border-t border-slate-200 dark:border-navy-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Estimated Rubric Score
                      </span>
                      <span className="text-base font-bold text-violetBrand-600 dark:text-violet-400">
                        {evaluationResult.analysis.overallScore} / 100
                      </span>
                    </div>

                    {evaluationResult.jobMatch && (
                      <div className="rounded-lg bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 p-3 space-y-2">
                        <div className="flex justify-between text-xs font-bold">
                          <span>JD Match ({evaluationResult.jobMatch.jobTitle})</span>
                          <span className="text-emerald-600">
                            {evaluationResult.jobMatch.matchScore}%
                          </span>
                        </div>
                        {evaluationResult.jobMatch.missingSkills?.length > 0 && (
                          <div>
                            <p className="text-[11px] text-slate-500 mb-1.5">
                              Missing JD skills (click to add if verified):
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {evaluationResult.jobMatch.missingSkills.map((skill) => (
                                <button
                                  key={skill}
                                  type="button"
                                  onClick={() => {
                                    addSkill(skill);
                                    toast.success(`Added ${skill} to Technical Skills.`);
                                  }}
                                  className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:opacity-80"
                                >
                                  + {skill}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {evaluationResult.analysis.atsSuggestions?.weakPoints?.length > 0 && (
                      <ul className="list-disc pl-4 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                        {evaluationResult.analysis.atsSuggestions.weakPoints.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Action Verb Library */}
              <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/50 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 dark:text-white flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-violetBrand-600 dark:text-violet-400" />
                  Action Verb Library (click to copy)
                </h3>
                <div className="space-y-2.5">
                  {ACTION_VERB_CATEGORIES.map((group) => (
                    <div key={group.category}>
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        {group.category}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {group.verbs.map((verb) => (
                          <button
                            key={verb}
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(verb);
                              toast.info(`Copied "${verb}"`);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-violetBrand-500"
                          >
                            {verb}
                            <Copy className="w-2.5 h-2.5 opacity-40" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Live A4 Preview */}
        <div
          className={`min-w-0 xl:col-span-7 space-y-3 ${
            mobilePane === "editor" ? "hidden xl:block print:block" : "block"
          }`}
        >
          <div className="no-print flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 px-1">
            <span>
              Template:{" "}
              <strong className="text-navy-900 dark:text-white">
                {TEMPLATE_CATALOG.find((t) => t.id === draft.template)?.name || draft.template}
              </strong>
            </span>
            <span>
              {liveWordCount <= 650
                ? "Optimal 1-page density"
                : "Consider Compact spacing to fit 1 page"}
            </span>
          </div>
          <ResumePreviewSheet draft={draft} />
        </div>
      </div>

      <BuildFromExtraModal
        open={extraModalOpen}
        onClose={() => setExtraModalOpen(false)}
        resumes={resumes}
        onDraftBuilt={(builtDraft) => {
          setActiveDraftId(null);
          setEvaluationResult(null);
          setDraft({
            ...createEmptyDraft(user),
            ...builtDraft,
            design: builtDraft.design || {
              accentColor: "navy",
              density: "standard",
              sectionOrder: DEFAULT_ORDER,
            },
          });
        }}
      />
    </AppShell>
  );
}
