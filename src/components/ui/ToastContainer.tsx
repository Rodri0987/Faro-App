import React from 'react';
import { Check, Info, X } from 'lucide-react';
import { useFaro } from '../../store/FaroContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useFaro();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 bg-[#0F172A] text-white px-4 py-3 rounded-lg border border-slate-700/80 shadow-lg"
        >
          <span className="mt-0.5 shrink-0 text-slate-300">
            {toast.tone === 'success' ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Info className="w-4 h-4 text-sky-400" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium leading-snug text-white">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Cerrar notificación"
            className="text-slate-400 hover:text-white transition-colors p-0.5 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
