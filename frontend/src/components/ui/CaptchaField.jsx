import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../services/api';

export function CaptchaField({
  value,
  onChange,
  onTokenChange,
  refreshTrigger = 0,
  error = '',
}) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(true);

  const loadCaptcha = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/auth/captcha', {}, { skipAuthRefresh: true });
      setQuestion(res.data?.question || '');
      onTokenChange(res.data?.captchaToken || '');
      onChange('');
    } catch {
      setQuestion('Không tải được mã');
      onTokenChange('');
    } finally {
      setLoading(false);
    }
  }, [onChange, onTokenChange]);

  useEffect(() => {
    loadCaptcha();
  }, [loadCaptcha, refreshTrigger]);

  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
        Xác nhận bảo mật (chống bot)
      </label>
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 font-display font-bold text-sm whitespace-nowrap select-none">
          <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
          <span>{loading ? '...' : question}</span>
        </div>
        <input
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Nhập kết quả"
          aria-label="Kết quả phép tính xác nhận bảo mật"
          required
          className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="button"
          onClick={loadCaptcha}
          disabled={loading}
          aria-label="Tải mã xác nhận mới"
          title="Tải mã xác nhận mới"
          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-indigo-600 disabled:opacity-50 transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
