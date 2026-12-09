import { Link } from "react-router-dom";
import { FileQuestion, ArrowLeft, Sparkles } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-8 text-center shadow-sm">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 flex items-center justify-center mb-4">
          <FileQuestion className="w-7 h-7" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-violetBrand-600 dark:text-violet-400">
          404 — Page Not Found
        </p>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white mt-2">
          We couldn&apos;t find that route
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
          The page you requested may have moved or the URL might be misspelled.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-semibold text-navy-900 dark:text-white hover:bg-slate-50 dark:hover:bg-navy-800"
          >
            <ArrowLeft className="w-4 h-4" />
            Landing Page
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-violetBrand-600 text-white text-sm font-semibold hover:bg-navy-800 dark:hover:bg-violetBrand-500"
          >
            <Sparkles className="w-4 h-4" />
            Workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
