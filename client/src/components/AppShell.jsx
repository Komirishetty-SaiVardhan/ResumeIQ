import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Sparkles,
  LayoutDashboard,
  FileSearch,
  FilePenLine,
  Target,
  Compass,
  History,
  UserCog,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/analyzer", label: "Resume Analyzer", icon: FileSearch },
  { to: "/builder", label: "AI Resume Builder", icon: FilePenLine },
  { to: "/job-matcher", label: "Job Matcher", icon: Target },
  { to: "/skill-gap", label: "Skill Gap Roadmap", icon: Compass },
  { to: "/history", label: "History & Compare", icon: History },
  { to: "/profile", label: "Profile & Settings", icon: UserCog },
];

export default function AppShell({ children, title = "Workspace", subtitle = "" }) {
  const { user, logout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 && window.innerWidth < 1024 : false
  );

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const renderSidebar = (isCompact) => {
    const navClass = ({ isActive }) =>
      `flex items-center ${isCompact ? "justify-center px-2" : "justify-between px-3.5"} py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors ${
        isActive
          ? "bg-violetBrand-600 text-white shadow-sm"
          : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 hover:text-navy-900 dark:hover:text-white"
      }`;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-navy-900 border-r border-slate-200 dark:border-navy-800">
        <div
          className={`h-16 ${
            isCompact ? "px-3 justify-center" : "px-4 sm:px-5 justify-between"
          } flex items-center border-b border-slate-200 dark:border-navy-800 gap-2`}
        >
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 shrink-0 rounded-xl bg-navy-900 dark:bg-violetBrand-600 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4 text-violet-300 dark:text-white" />
            </div>
            {!isCompact && (
              <span className="text-base font-bold tracking-tight text-navy-900 dark:text-white truncate">
                ResumeIQ
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="md:hidden p-2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>

          {!isCompact && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className={`flex-1 ${isCompact ? "p-2" : "p-3.5"} space-y-1 overflow-y-auto`}>
          {isCompact && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="w-full mb-2 flex items-center justify-center py-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                title={isCompact ? item.label : undefined}
                className={navClass}
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </span>
                    {!isCompact && isActive && <ChevronRight className="w-3.5 h-3.5 opacity-80 shrink-0" />}
                  </>
                )}
              </NavLink>
            );
          })}

          {user?.role === "admin" && (
            <div className="pt-3 mt-3 border-t border-slate-200 dark:border-navy-800 space-y-1">
              {!isCompact && (
                <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Administration
                </p>
              )}
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                title={isCompact ? "System Diagnostics" : undefined}
                className={navClass}
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3 min-w-0">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      {!isCompact && <span className="truncate">System Diagnostics</span>}
                    </span>
                    {!isCompact && isActive && <ChevronRight className="w-3.5 h-3.5 opacity-80 shrink-0" />}
                  </>
                )}
              </NavLink>
            </div>
          )}
        </nav>

        <div className={`${isCompact ? "p-2" : "p-3.5"} border-t border-slate-200 dark:border-navy-800 space-y-2`}>
          {!isCompact && (
            <div className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800/70 border border-slate-200 dark:border-navy-700">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-navy-900 dark:text-white truncate">
                  {user?.name || "Account"}
                </p>
                {user?.role === "admin" && (
                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-violetBrand-100 dark:bg-violetBrand-600/20 text-[10px] font-bold uppercase text-violetBrand-600 dark:text-violet-300">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user?.targetRole || user?.email}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={isCompact ? "Sign out" : undefined}
            className={`w-full flex items-center ${
              isCompact ? "justify-center px-2" : "gap-2.5 px-3.5"
            } py-2.5 min-h-[40px] rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCompact && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100 flex">
      {/* Tablet (collapsible) & Desktop Sidebar */}
      <aside
        className={`no-print hidden md:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        {renderSidebar(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 md:hidden flex" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{renderSidebar(false)}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 bg-white/95 dark:bg-navy-900/95 backdrop-blur border-b border-slate-200 dark:border-navy-800 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-bold text-navy-900 dark:text-white truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <Link
              to="/analyzer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-navy-900 dark:bg-violetBrand-600 hover:bg-navy-800 dark:hover:bg-violetBrand-500 text-white text-xs font-semibold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-300 dark:text-white" />
              <span>Analyze Resume</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
