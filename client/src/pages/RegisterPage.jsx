import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Sparkles, User, Mail, Lock, AlertCircle, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../services/api";

export default function RegisterPage() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    try {
      await register({ name, email, password });
      toast.success("Account created! Welcome to ResumeIQ.");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-sm p-5 sm:p-8">
        <Link to="/" className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-xl bg-navy-900 dark:bg-violetBrand-600 text-white flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-violet-300 dark:text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-900 dark:text-white">Create your account</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Start analyzing & building resumes with ResumeIQ
            </p>
          </div>
        </Link>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sai Vardhan"
                className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-violetBrand-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-violetBrand-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-950 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-violetBrand-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[44px] rounded-xl bg-navy-900 dark:bg-violetBrand-600 hover:bg-navy-800 dark:hover:bg-violetBrand-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {loading ? "Creating account..." : "Create Account"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link to="/" className="hover:text-navy-900 dark:hover:text-white">
            &larr; Back to home
          </Link>
          <span>
            Already registered?{" "}
            <Link to="/login" className="font-semibold text-violetBrand-600 dark:text-violet-400">
              Sign in
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}
