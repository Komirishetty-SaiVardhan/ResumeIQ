import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  UploadCloud,
  CheckCircle2,
  Target,
  Compass,
  FilePenLine,
  History,
  ShieldCheck,
  ArrowRight,
  ChevronDown,
  Sun,
  Moon,
  Layers,
  BarChart3,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const FEATURES = [
  {
    icon: BarChart3,
    title: "100-Point Rubric Intelligence",
    desc: "Evaluates skills, quantified project impact, education, structure, keywords, and readability with transparent weights.",
  },
  {
    icon: ShieldCheck,
    title: "ATS Compatibility Audit",
    desc: "Flags missing standard sections, weak passive bullets, formatting bottlenecks, and contact header issues.",
  },
  {
    icon: Target,
    title: "Weighted Job Description Matcher",
    desc: "Benchmarks your resume against any JD across technical skills (60%), domain keywords (30%), and project relevance (10%).",
  },
  {
    icon: Compass,
    title: "Actionable Skill Gap Roadmap",
    desc: "Pinpoints missing high-priority skills and maps out focused learning topics and portfolio actions.",
  },
  {
    icon: FilePenLine,
    title: "AI Resume Builder & PDF Export",
    desc: "Switch between Executive, Modern Tech, and Minimal ATS templates, polish bullets, and export selectable vector PDFs.",
  },
  {
    icon: History,
    title: "Version History & Score Diff",
    desc: "Track score progression across resume revisions, compare category deltas side-by-side, and download reports.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Upload Your PDF or DOCX",
    desc: "ResumeIQ extracts text securely in memory without writing raw files to disk and parses sections automatically.",
  },
  {
    step: "02",
    title: "Add an Optional Target Role",
    desc: "Paste any job description to calculate skill overlap, missing keywords, and role-specific project relevance.",
  },
  {
    step: "03",
    title: "Refine & Export in Builder",
    desc: "Apply prioritized improvements directly inside the multi-template Resume Builder and export a clean ATS-friendly PDF.",
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      "Seeing the exact breakdown between quantified project metrics and missing TypeScript/Docker keywords helped me rewrite three vague bullets before campus placements.",
    author: "Ananya R.",
    role: "Final-Year B.Tech CSE Student (Sample)",
  },
  {
    quote:
      "The job description matcher immediately highlighted why my backend resume wasn't matching full-stack postings—and gave me a clean roadmap to close those gaps.",
    author: "Karthik M.",
    role: "Junior Software Engineer (Sample)",
  },
  {
    quote:
      "Importing my parsed PDF straight into the Minimal ATS builder template saved hours of formatting headaches across Word and Docs.",
    author: "Priya S.",
    role: "Product & Data Analyst Applicant (Sample)",
  },
];

const FAQS = [
  {
    q: "Is the ATS score an official score used by every company?",
    a: "No. ATS compatibility and quality scores are transparent estimates calculated from structured heuristics and AI evaluation. Real recruitment systems (such as Greenhouse, Lever, Workday, and Taleo) parse and rank candidates differently.",
  },
  {
    q: "What happens if Gemini API is not configured or rate-limited?",
    a: "ResumeIQ seamlessly falls back to its deterministic rule-based evaluation engine on the backend so you always receive reliable rubric scores, skill extraction, and recommendations without broken screens.",
  },
  {
    q: "Are my uploaded resume files stored publicly?",
    a: "No. Uploads are parsed in memory using pdf-parse and mammoth, never written to public disk storage, and stored per-user behind JWT authentication.",
  },
  {
    q: "How does the Resume Builder export PDFs?",
    a: "The builder renders a dedicated print-optimized A4 layout so exported PDFs contain clean, selectable vector text rather than flattened screenshots—essential for real ATS parsers.",
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [openFaq, setOpenFaq] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);

  return (
    <div className="min-h-screen bg-white dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-navy-950/90 backdrop-blur border-b border-slate-200 dark:border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-navy-900 dark:bg-violetBrand-600 text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-violet-300 dark:text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-navy-900 dark:text-white">
              ResumeIQ
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              Pricing
            </a>
            <a href="#faq" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              FAQ
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {user ? (
              <Link
                to={user.role === "admin" ? "/admin" : "/dashboard"}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 dark:bg-violetBrand-600 hover:bg-navy-800 dark:hover:bg-violetBrand-500 text-white text-sm font-semibold transition-colors"
              >
                Open Workspace
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 dark:bg-violetBrand-600 hover:bg-navy-800 dark:hover:bg-violetBrand-500 text-white text-sm font-semibold transition-colors"
                >
                  Sign up free
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileNav((v) => !v)}
            className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-navy-800"
            aria-label="Toggle menu"
          >
            {mobileNav ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileNav && (
          <div className="md:hidden border-t border-slate-200 dark:border-navy-800 px-4 py-4 space-y-3 bg-white dark:bg-navy-950">
            <div className="flex flex-col space-y-2 text-sm font-medium">
              <a href="#features" onClick={() => setMobileNav(false)} className="py-1.5">Features</a>
              <a href="#how-it-works" onClick={() => setMobileNav(false)} className="py-1.5">How It Works</a>
              <a href="#pricing" onClick={() => setMobileNav(false)} className="py-1.5">Pricing</a>
              <a href="#faq" onClick={() => setMobileNav(false)} className="py-1.5">FAQ</a>
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-navy-800 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-xl border border-slate-200 dark:border-navy-800"
              >
                {resolvedTheme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
              {user ? (
                <Link
                  to={user.role === "admin" ? "/admin" : "/dashboard"}
                  className="flex-1 text-center py-2.5 rounded-xl bg-navy-900 dark:bg-violetBrand-600 text-white text-sm font-semibold"
                >
                  Open Workspace
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="flex-1 text-center py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-semibold"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className="flex-1 text-center py-2.5 rounded-xl bg-navy-900 dark:bg-violetBrand-600 text-white text-sm font-semibold"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-24 bg-slate-50/70 dark:bg-navy-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Resume Intelligence Platform
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-navy-900 dark:text-white leading-tight">
              Your Resume Deserves More Than an ATS Score.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Go beyond opaque percentages. ResumeIQ combines structured rubric scoring, job-description matching, prioritized skill gap roadmaps, and an ATS-safe resume builder in one workspace.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <Link
                to={user ? "/analyzer" : "/register"}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[44px] rounded-xl bg-navy-900 dark:bg-violetBrand-600 hover:bg-navy-800 dark:hover:bg-violetBrand-500 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <UploadCloud className="w-4 h-4 text-violet-300 dark:text-white" />
                Upload Resume
              </Link>
              <a
                href="#how-it-works"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[44px] rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-sm font-semibold text-navy-900 dark:text-slate-100 transition-colors"
              >
                See How It Works
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                PDF & DOCX parsing
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Transparent 100-pt rubric
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Vector PDF Builder
              </span>
            </div>
          </div>

          {/* Product Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 shadow-xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-navy-800 pb-3.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 shrink-0 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 shrink-0 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 shrink-0 rounded-full bg-emerald-400" />
                  <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                    Interactive Product Preview
                  </span>
                </div>
                <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  ATS: High
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div className="rounded-xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-navy-700 p-4 text-center">
                  <div className="text-3xl font-extrabold text-navy-900 dark:text-white">81</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Estimated Quality / 100</div>
                  <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300">
                    Strong Profile
                  </span>
                </div>

                <div className="sm:col-span-2 space-y-2.5">
                  {[
                    { label: "Skills Relevance", val: "21 / 25", pct: "84%" },
                    { label: "Projects & Experience", val: "20 / 25", pct: "80%" },
                    { label: "Structure & ATS Format", val: "13 / 15", pct: "87%" },
                    { label: "Keyword Alignment", val: "12 / 15", pct: "80%" },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-200">{row.label}</span>
                        <span className="text-slate-500 dark:text-slate-400">{row.val}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-navy-800 overflow-hidden">
                        <div className="h-full rounded-full bg-violetBrand-600" style={{ width: row.pct }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-navy-800/60 border border-slate-200 dark:border-navy-700 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-navy-900 dark:text-white">
                    Target JD Match: Full Stack Engineer
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Matched: React, Node.js, MongoDB • Missing: TypeScript, Docker
                  </div>
                </div>
                <span className="text-sm font-bold text-violetBrand-600 dark:text-violet-300">
                  74% Match
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white dark:bg-navy-900/40 border-y border-slate-100 dark:border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-violetBrand-600 dark:text-violet-400">
              Platform Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white mt-2">
              Everything required to audit, tailor, and rebuild your resume
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2">
              Designed for technical candidates, engineers, and placement applicants who want concrete diagnostics instead of vague buzzwords.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 p-6 hover:border-violetBrand-500/60 transition-colors"
                >
                  <div className="h-10 w-10 rounded-xl bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-navy-900 dark:text-white">{feat.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works & Optimization Benefits */}
      <section id="how-it-works" className="py-20 bg-slate-50/70 dark:bg-navy-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-violetBrand-600 dark:text-violet-400">
              Workflow
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white mt-2">
              From raw PDF to interview-ready in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 p-6"
              >
                <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-lg bg-navy-900 dark:bg-violetBrand-600 text-white mb-4">
                  Step {s.step}
                </span>
                <h3 className="text-base font-bold text-navy-900 dark:text-white">{s.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Benefits Callout */}
          <div className="rounded-2xl bg-navy-900 dark:bg-navy-900 border border-navy-800 text-white p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-300">
                <Layers className="w-4 h-4" />
                Why Resume Optimization Matters
              </div>
              <h3 className="text-2xl font-bold">
                Fix silent parser failures and weak bullet phrasing before you apply
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Most strong candidates get filtered out not for lack of skill, but because multi-column layouts break text extraction or project bullets omit measurable impact and role keywords.
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                "Action-verb & metric audit",
                "Domain keyword alignment",
                "Missing section alerts",
                "Side-by-side version diff",
              ].map((benefit) => (
                <div
                  key={benefit}
                  className="flex items-center gap-2 rounded-xl bg-navy-800/90 border border-navy-700 px-3.5 py-3"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-medium text-slate-100">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-white dark:bg-navy-900/40 border-y border-slate-100 dark:border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-violetBrand-600 dark:text-violet-400">
              Pricing Plans
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white mt-2">
              Simple plans for job seekers & campus cohorts
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: "Starter",
                price: "$0",
                period: "forever",
                desc: "Full core resume intelligence for individual job seekers.",
                features: [
                  "PDF & DOCX text extraction",
                  "100-point rubric & ATS audit",
                  "Job description matcher",
                  "3 Resume Builder templates + PDF export",
                ],
                cta: "Get Started Free",
                highlighted: false,
              },
              {
                name: "Pro Career",
                price: "$12",
                period: "/ month",
                desc: "For active applicants tailoring resumes across multiple roles.",
                features: [
                  "Everything in Starter",
                  "Priority Gemini AI deep evaluation",
                  "Unlimited saved drafts & history compare",
                  "Downloadable diagnostic reports",
                ],
                cta: "Start Pro Trial",
                highlighted: true,
              },
              {
                name: "Campus & Teams",
                price: "Custom",
                period: "per cohort",
                desc: "Built for university placement cells and engineering bootcamps.",
                features: [
                  "Cohort-wide rubric benchmarking",
                  "Custom skill catalogs & JD libraries",
                  "Dedicated environment & API quotas",
                  "Role-based access controls",
                ],
                cta: "Create Account",
                highlighted: false,
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-6 flex flex-col justify-between border ${
                  plan.highlighted
                    ? "border-violetBrand-600 bg-white dark:bg-navy-900 shadow-lg ring-1 ring-violetBrand-600/20"
                    : "border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-navy-900 dark:text-white">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300">
                        Recommended
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-navy-900 dark:text-white">
                      {plan.price}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{plan.period}</span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{plan.desc}</p>

                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={user ? "/dashboard" : "/register"}
                  className={`mt-8 block text-center py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors ${
                    plan.highlighted
                      ? "bg-violetBrand-600 hover:bg-violetBrand-500 text-white"
                      : "bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-navy-900 dark:text-white"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="py-20 bg-slate-50/70 dark:bg-navy-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-violetBrand-600 dark:text-violet-400">
              Sample User Stories (Illustrative)
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white mt-2">
              How candidates use ResumeIQ before applying
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((item) => (
              <div
                key={item.author}
                className="rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 p-6 flex flex-col justify-between"
              >
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-navy-800">
                  <div className="text-sm font-bold text-navy-900 dark:text-white">{item.author}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{item.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 bg-white dark:bg-navy-900/40 border-t border-slate-100 dark:border-navy-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-violetBrand-600 dark:text-violet-400">
              FAQ
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white mt-2">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm text-navy-900 dark:text-white"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy-950 text-slate-400 py-12 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-white font-bold">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span>ResumeIQ</span>
            </div>
            <p className="text-xs text-slate-400 mt-2 max-w-md">
              ATS scores and match percentages are structured estimates intended for self-review and vary across real recruitment platforms.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs font-medium">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how-it-works" className="hover:text-white">How It Works</a>
            <a href="#pricing" className="hover:text-white">Pricing</a>
            <a href="#faq" className="hover:text-white">FAQ</a>
            <Link to="/login" className="hover:text-white">Sign in</Link>
            <Link to="/register" className="hover:text-white">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
