import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const ToastHost: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm lg:bottom-5 lg:right-5 no-print"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClass =
          toast.tone === 'success'
            ? 'border-emerald-200 bg-white text-slate-900'
            : toast.tone === 'error'
              ? 'border-red-200 bg-white text-red-900'
              : 'border-slate-200 bg-white text-slate-900';

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm shadow-lg ${toneClass}`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            ) : toast.tone === 'error' ? (
              <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Info className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span className="flex-1 text-xs leading-relaxed font-medium">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Fermer le message"
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
