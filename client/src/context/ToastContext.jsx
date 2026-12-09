import { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (type, message) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  const toast = {
    success: (msg) => pushToast("success", msg),
    error: (msg) => pushToast("error", msg),
    info: (msg) => pushToast("info", msg),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}

      <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((item) => {
          const styles =
            item.type === "success"
              ? "bg-white dark:bg-navy-800 border-emerald-200 dark:border-emerald-700 text-slate-800 dark:text-slate-100"
              : item.type === "error"
              ? "bg-white dark:bg-navy-800 border-rose-200 dark:border-rose-700 text-rose-700 dark:text-rose-200"
              : "bg-white dark:bg-navy-800 border-slate-200 dark:border-navy-700 text-slate-800 dark:text-slate-100";

          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border shadow-lg px-4 py-3 text-sm transition-all ${styles}`}
            >
              {item.type === "success" && (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              )}
              {item.type === "error" && (
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              )}
              {item.type === "info" && (
                <Info className="w-4 h-4 text-violetBrand-500 shrink-0 mt-0.5" />
              )}
              <span className="flex-1 font-medium">{item.message}</span>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
