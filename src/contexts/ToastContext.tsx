import React, {createContext, useCallback, useContext, useState} from 'react';
import {AlertTriangle, CheckCircle2, Info, X} from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
  confirmAction: (options: ConfirmOptions) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({children}: {children: React.ReactNode}) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);

  const showToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), {id, message, variant}]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const confirmAction = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({options, resolve});
    });
  }, []);

  const handleConfirmChoice = (accepted: boolean) => {
    if (confirmState) {
      confirmState.resolve(accepted);
      setConfirmState(null);
    }
  };

  return (
    <ToastContext.Provider value={{showToast, confirmAction}}>
      {children}

      {/* Floating Toasts */}
      <div
        aria-live="polite"
        className="fixed bottom-20 right-4 left-4 z-50 flex flex-col items-end gap-2 pointer-events-none md:bottom-6 md:left-auto md:max-w-sm"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
              toast.variant === 'success'
                ? 'bg-[#0F1E3C] text-white border-[#0F1E3C]'
                : toast.variant === 'error'
                  ? 'bg-[#D92B2B] text-white border-[#D92B2B]'
                  : 'bg-white text-[#0F1E3C] border-slate-200'
            }`}
          >
            {toast.variant === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />}
            {toast.variant === 'error' && <AlertTriangle className="h-4 w-4 shrink-0 text-white" />}
            {toast.variant === 'info' && <Info className="h-4 w-4 shrink-0 text-[#0F1E3C]" />}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="p-1 opacity-80 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* In-App Confirmation Dialog */}
      {confirmState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3C]/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-[#0F1E3C]">{confirmState.options.title}</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{confirmState.options.message}</p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => handleConfirmChoice(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                {confirmState.options.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmChoice(true)}
                className={`min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold text-white transition-colors ${
                  confirmState.options.destructive
                    ? 'bg-[#D92B2B] hover:bg-[#B82020]'
                    : 'bg-[#0F1E3C] hover:bg-[#192F59]'
                }`}
              >
                {confirmState.options.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
