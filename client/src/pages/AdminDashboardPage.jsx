import { useCallback, useEffect, useState } from "react";
import {
  Cpu,
  Database,
  RefreshCw,
  ShieldCheck,
  Users,
  FileText,
  BarChart3,
  Lock,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import AppShell from "../components/AppShell";
import {
  fetchAdminDiagnostics,
  updateAdminUserRole,
  extractErrorMessage,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

function getBadgeStyle(state) {
  if (state === "active") {
    return "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
  }
  if (state === "error") {
    return "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800";
  }
  return "bg-slate-200/80 dark:bg-navy-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-navy-700";
}

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [diagnostics, setDiagnostics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState("");
  const [error, setError] = useState("");

  const loadDiagnostics = useCallback((isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    fetchAdminDiagnostics()
      .then((data) => {
        setDiagnostics(data);
        setError("");
      })
      .catch((err) => {
        setError(extractErrorMessage(err, "Unable to load admin diagnostics."));
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    loadDiagnostics(false);
  }, [loadDiagnostics]);

  const handleRoleToggle = async (targetUser) => {
    const nextRole = targetUser.role === "admin" ? "user" : "admin";
    setUpdatingUserId(targetUser.id);
    try {
      const updated = await updateAdminUserRole(targetUser.id, nextRole);
      setDiagnostics((prev) =>
        prev
          ? {
              ...prev,
              users: (prev.users || []).map((u) => (u.id === updated.id ? updated : u)),
            }
          : prev
      );
      toast.success(`Updated ${updated.name}'s role to "${updated.role}".`);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to update user role."));
    } finally {
      setUpdatingUserId("");
    }
  };

  const engines = diagnostics?.engines;
  const system = diagnostics?.system;
  const metrics = diagnostics?.metrics;
  const users = diagnostics?.users || [];

  const analyticsChartData = metrics
    ? [
        { name: "Users", count: metrics.totalUsers ?? 0 },
        { name: "Resumes", count: metrics.totalResumes ?? 0 },
        { name: "Analyses", count: metrics.totalAnalyses ?? 0 },
        { name: "Gemini", count: metrics.geminiHybridAnalyses ?? 0 },
        { name: "Rule-Based", count: metrics.ruleBasedAnalyses ?? 0 },
        { name: "Drafts", count: metrics.totalDrafts ?? 0 },
      ]
    : [];

  const engineCards = engines
    ? [
        {
          name: "PDF / DOCX Extraction",
          badge: engines.pdfTextExtraction?.status || "Failure",
          state: engines.pdfTextExtraction?.status === "Success" ? "active" : "inactive",
          detail: engines.pdfTextExtraction?.detail,
        },
        {
          name: "spaCy NER",
          badge: engines.spacy?.label || "Inactive",
          state: engines.spacy?.active
            ? "active"
            : engines.spacy?.label === "Error"
            ? "error"
            : "inactive",
          detail: engines.spacy?.detail,
        },
        {
          name: "NLTK Preprocessing",
          badge: engines.nltk?.label || "Inactive",
          state: engines.nltk?.active
            ? "active"
            : engines.nltk?.label === "Error"
            ? "error"
            : "inactive",
          detail: engines.nltk?.detail,
        },
        {
          name: "Scikit-learn TF-IDF",
          badge: engines.tfidf?.label || "Inactive",
          state: engines.tfidf?.active ? "active" : "inactive",
          detail: engines.tfidf?.detail,
        },
        {
          name: "Cosine Similarity",
          badge: engines.cosineSimilarity?.label || "Inactive",
          state: engines.cosineSimilarity?.active ? "active" : "inactive",
          detail: engines.cosineSimilarity?.detail,
        },
        {
          name: "Sentence Transformers",
          badge: engines.semanticMatching?.label || "Inactive",
          state: engines.semanticMatching?.active ? "active" : "inactive",
          detail: engines.semanticMatching?.detail,
        },
        {
          name: "Gemini AI Engine",
          badge: engines.geminiApi?.label || "Disconnected",
          state: engines.geminiApi?.connected
            ? "active"
            : engines.geminiApi?.label === "Error"
            ? "error"
            : "inactive",
          detail: engines.geminiApi?.detail,
        },
      ]
    : [];

  return (
    <AppShell
      title="Admin System Diagnostics"
      subtitle="Role-protected backend runtime telemetry, NLP pipeline status, and platform metrics"
    >
      <div className="space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-violetBrand-200 dark:border-violet-900/60 bg-violetBrand-50/70 dark:bg-violetBrand-600/10 p-4">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="h-10 w-10 shrink-0 rounded-xl bg-violetBrand-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-navy-900 dark:text-white">
                Administrator Access Verified
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                API keys, database credentials, and internal error traces are never transmitted to the client.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadDiagnostics(true)}
            disabled={loading || refreshing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-navy-900 dark:text-white hover:bg-slate-50 dark:hover:bg-navy-800 disabled:opacity-50 transition-colors shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh Diagnostics
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Platform & Database Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 flex items-center gap-4">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Database
              </p>
              <p className="text-lg font-bold text-navy-900 dark:text-white capitalize truncate">
                {loading ? "..." : system?.database?.status || "unknown"}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {system?.environment || "—"}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 flex items-center gap-4">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Registered Users
              </p>
              <p className="text-2xl font-bold text-navy-900 dark:text-white">
                {loading ? "..." : metrics?.totalUsers ?? 0}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 flex items-center gap-4">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-navy-900 dark:bg-navy-800 text-white flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-violet-300" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Total Analyses
              </p>
              <p className="text-2xl font-bold text-navy-900 dark:text-white">
                {loading ? "..." : metrics?.totalAnalyses ?? 0}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {metrics?.geminiHybridAnalyses ?? 0} Gemini • {metrics?.ruleBasedAnalyses ?? 0} Rule-based
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 flex items-center gap-4">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Resumes & Drafts
              </p>
              <p className="text-2xl font-bold text-navy-900 dark:text-white">
                {loading ? "..." : `${metrics?.totalResumes ?? 0} / ${metrics?.totalDrafts ?? 0}`}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                API uptime: {system?.uptimeSeconds ?? 0}s
              </p>
            </div>
          </div>
        </div>

        {/* Platform Activity Chart + NLP Monitoring */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="min-w-0 lg:col-span-5 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-violetBrand-600 dark:text-violet-400" />
                Platform Usage Analytics
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live aggregate counts across stored MongoDB collections
              </p>
            </div>

            {loading ? (
              <div className="h-60 rounded-xl bg-slate-100 dark:bg-navy-800 animate-pulse" />
            ) : (
              <div className="h-60 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analyticsChartData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.25} vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        borderColor: "#CBD5E1",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" fill="#7C3AED" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* NLP & AI Runtime Diagnostics */}
          <section className="min-w-0 lg:col-span-7 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-violetBrand-600 dark:text-violet-400" />
                  NLP & AI Engine Runtime Status
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Live probes from the Python NLP worker, extraction service, and Gemini API.
                </p>
              </div>
              {engines?.checkedAt && (
                <span className="text-[11px] text-slate-400">
                  Checked: {new Date(engines.checkedAt).toLocaleTimeString()}
                </span>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-14 rounded-xl bg-slate-100 dark:bg-navy-800 animate-pulse"
                  />
                ))}
              </div>
            ) : engineCards.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {engineCards.map((item) => (
                  <div
                    key={item.name}
                    className="rounded-xl border border-slate-200 dark:border-navy-800 bg-slate-50/70 dark:bg-navy-950/50 px-3.5 py-2.5 flex items-center justify-between gap-2 min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-navy-900 dark:text-white truncate">
                        {item.name}
                      </div>
                      <div
                        className="text-[11px] text-slate-500 dark:text-slate-400 truncate"
                        title={item.detail}
                      >
                        {item.detail}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getBadgeStyle(
                        item.state
                      )}`}
                    >
                      {item.badge}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No diagnostic telemetry returned.
              </p>
            )}
          </section>
        </div>

        {/* User Management Table (Desktop) & Stacked Cards (Mobile) */}
        <section className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-violetBrand-600 dark:text-violet-400" />
                User Accounts & Role Management ({users.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Sanitized account directory (password hashes and private resumes remain isolated).
              </p>
            </div>
          </div>

          {loading ? (
            <div className="h-24 rounded-xl bg-slate-100 dark:bg-navy-800 animate-pulse" />
          ) : users.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No user accounts found.</p>
          ) : (
            <>
              {/* Mobile Stacked Cards */}
              <div className="space-y-3 md:hidden">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <div
                      key={u.id}
                      className="rounded-xl border border-slate-200 dark:border-navy-800 bg-slate-50/70 dark:bg-navy-950/40 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                            {u.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {u.email}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            u.role === "admin"
                              ? "bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 border-violet-200 dark:border-violet-800"
                              : "bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-navy-700"
                          }`}
                        >
                          {u.role}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-navy-800 text-xs">
                        <span className="text-slate-500 dark:text-slate-400 truncate">
                          {u.experienceLevel}
                        </span>
                        <button
                          type="button"
                          disabled={isSelf || updatingUserId === u.id}
                          onClick={() => handleRoleToggle(u)}
                          className="shrink-0 px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 font-semibold text-navy-900 dark:text-white disabled:opacity-45"
                        >
                          {isSelf
                            ? "Current Admin"
                            : updatingUserId === u.id
                            ? "Saving..."
                            : u.role === "admin"
                            ? "Set User"
                            : "Make Admin"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop / Tablet Responsive Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-navy-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      <th className="py-2.5 pr-4 font-semibold">Name</th>
                      <th className="py-2.5 pr-4 font-semibold">Email</th>
                      <th className="py-2.5 pr-4 font-semibold">Level</th>
                      <th className="py-2.5 pr-4 font-semibold">Role</th>
                      <th className="py-2.5 pr-4 font-semibold">Joined</th>
                      <th className="py-2.5 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                    {users.map((u) => {
                      const isSelf = u.id === currentUser?.id;
                      return (
                        <tr key={u.id}>
                          <td className="py-3 pr-4 font-semibold text-navy-900 dark:text-white whitespace-nowrap">
                            {u.name}
                          </td>
                          <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{u.email}</td>
                          <td className="py-3 pr-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {u.experienceLevel}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                u.role === "admin"
                                  ? "bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 border-violet-200 dark:border-violet-800"
                                  : "bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-navy-700"
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {new Date(u.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              disabled={isSelf || updatingUserId === u.id}
                              onClick={() => handleRoleToggle(u)}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 font-semibold text-navy-900 dark:text-white disabled:opacity-45"
                            >
                              {isSelf
                                ? "Current Admin"
                                : updatingUserId === u.id
                                ? "Saving..."
                                : u.role === "admin"
                                ? "Set User"
                                : "Make Admin"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* Runtime Security Footer */}
        <section className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Protected by backend JWT + <code className="font-mono">requireAdmin</code> RBAC middleware.
            </span>
          </div>
          <span className="text-slate-500 dark:text-slate-400">
            {system?.service || "ai-resume-analyzer-api"}
          </span>
        </section>
      </div>
    </AppShell>
  );
}
