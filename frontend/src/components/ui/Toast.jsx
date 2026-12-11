import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export function Toast({ message, type = 'success', onClose }) {
  if (!message) return null;

  const isError = type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] rounded-xl border px-4 py-3 shadow-lg flex items-start gap-3 ${
        isError
          ? 'bg-rose-50 border-rose-200 text-rose-800'
          : 'bg-white border-slate-200 text-brand-text'
      }`}
    >
      {isError ? (
        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="w-5 h-5 text-accent-700 shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <p className="text-sm font-medium flex-1">{message}</p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-brand-text hover:bg-slate-100"
          aria-label="Đóng thông báo"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
