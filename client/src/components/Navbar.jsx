import { Link, NavLink, useNavigate } from "react-router-dom";
import { Sparkles, LayoutDashboard, History, LogOut, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? "bg-violetBrand-100 text-violetBrand-600"
        : "text-slate-600 hover:bg-slate-100 hover:text-navy-900"
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-navy-900 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4 text-violet-300" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-navy-900">
                ResumeIQ
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-violetBrand-100 text-violetBrand-600">
                AI Analyzer
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </NavLink>
            <NavLink to="/history" className={navLinkClass}>
              <History className="w-4 h-4" />
              Resumes & History
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-sm">
                <User className="w-4 h-4 text-violetBrand-600" />
                <span className="font-medium max-w-[160px] truncate">{user.name}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile bottom/secondary nav */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2">
        <NavLink to="/" end className={navLinkClass}>
          <LayoutDashboard className="w-4 h-4" />
          Dashboard
        </NavLink>
        <NavLink to="/history" className={navLinkClass}>
          <History className="w-4 h-4" />
          History
        </NavLink>
      </div>
    </header>
  );
}
