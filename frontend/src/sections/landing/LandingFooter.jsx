import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Button } from '../../components/ui/Button';
import { apiRequest } from '../../services/api';

const leadFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự).'),
  email: z.string().trim().email('Email không đúng định dạng.'),
  phone: z.string().trim().max(25, 'Số điện thoại quá dài.').optional(),
  organizationName: z.string().trim().max(160).optional(),
  roleType: z.enum(['SCHOOL', 'COMPANY', 'STUDENT', 'OTHER']),
  message: z.string().trim().max(1000, 'Nội dung tối đa 1000 ký tự.').optional(),
  consentPersonalData: z.literal(true, {
    errorMap: () => ({
      message: 'Vui lòng đồng ý cho phép xử lý dữ liệu cá nhân.',
    }),
  }),
  website: z.string().optional().default(''),
});

export function LandingFooter() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    organizationName: '',
    roleType: 'SCHOOL',
    message: '',
    consentPersonalData: false,
    website: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setFieldErrors({});
    setServerError('');
    setSuccessMessage('');

    const parsed = leadFormSchema.safeParse(form);
    if (!parsed.success) {
      const next = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0]] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest(
        '/leads',
        {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        },
        { skipAuthRefresh: true }
      );
      setSuccessMessage(res.message);
      setForm({
        fullName: '',
        email: '',
        phone: '',
        organizationName: '',
        roleType: 'SCHOOL',
        message: '',
        consentPersonalData: false,
        website: '',
      });
    } catch (err) {
      setServerError(err.message || 'Không thể gửi thông tin tư vấn.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <footer
      id="lien-he"
      className="bg-slate-900 text-slate-300 border-t border-slate-800 pt-16 pb-10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          {/* Col 1: Brand */}
          <div className="lg:col-span-4 space-y-4">
            <Logo to="/" dark />
            <p className="text-sm text-slate-400 leading-relaxed">
              EduFlow – Một nền tảng, kết nối toàn diện nhà trường, doanh nghiệp
              và sinh viên.
            </p>
            <div className="text-xs text-slate-500">
              Email liên hệ: contact@eduflow.vn • Việt Nam
            </div>
          </div>

          {/* Col 2: Điều hướng */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Khám phá
            </h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <a href="#van-de" className="hover:text-white transition">
                  Vấn đề hợp tác
                </a>
              </li>
              <li>
                <a href="#dinh-huong" className="hover:text-white transition">
                  Trắc nghiệm định hướng
                </a>
              </li>
              <li>
                <a href="#quy-trinh" className="hover:text-white transition">
                  Quy trình hoạt động
                </a>
              </li>
              <li>
                <a href="#doi-tuong" className="hover:text-white transition">
                  Đối tượng sử dụng
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Tài khoản */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Truy cập
            </h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/login" className="hover:text-white transition">
                  Đăng nhập
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition">
                  Đăng ký tài khoản
                </Link>
              </li>
              <li>
                <a href="#tinh-nang" className="hover:text-white transition">
                  Skill Passport & QR
                </a>
              </li>
              <li>
                <a href="#gioi-thieu" className="hover:text-white transition">
                  Giới thiệu
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Consultation Form */}
          <div className="lg:col-span-4">
            <div className="bg-slate-800/70 rounded-2xl p-5 border border-slate-700/80">
              <h4 className="text-sm font-bold text-white mb-1">
                Đăng ký tư vấn & trải nghiệm thí điểm
              </h4>
              <p className="text-xs text-slate-400 mb-4">
                Để lại thông tin, đội ngũ EduFlow sẽ liên hệ giới thiệu giải
                pháp phù hợp.
              </p>

              {successMessage && (
                <div
                  role="status"
                  className="mb-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 flex items-start gap-2 text-xs text-emerald-200"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{successMessage}</span>
                </div>
              )}

              {serverError && (
                <div
                  role="alert"
                  className="mb-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                <div>
                  <input
                    type="text"
                    placeholder="Họ và tên / Người liên hệ *"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm({ ...form, fullName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-xs text-rose-400">
                      {fieldErrors.fullName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <input
                      type="email"
                      placeholder="Email liên hệ *"
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                    {fieldErrors.email && (
                      <p className="mt-1 text-xs text-rose-400">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>
                  <select
                    value={form.roleType}
                    onChange={(e) =>
                      setForm({ ...form, roleType: e.target.value })
                    }
                    aria-label="Đơn vị của bạn"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="SCHOOL">Nhà trường / Khoa</option>
                    <option value="COMPANY">Doanh nghiệp</option>
                    <option value="STUDENT">Sinh viên</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>

                <input
                  type="text"
                  placeholder="Tên Trường / Khoa / Doanh nghiệp"
                  value={form.organizationName}
                  onChange={(e) =>
                    setForm({ ...form, organizationName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />

                {/* Honeypot anti-spam */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="leadWebsite">Website</label>
                  <input
                    id="leadWebsite"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) =>
                      setForm({ ...form, website: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.consentPersonalData}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          consentPersonalData: e.target.checked,
                        })
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500 focus:ring-indigo-500"
                    />
                    <span>
                      Tôi đồng ý cho phép EduFlow thu thập và xử lý thông tin cá
                      nhân để liên hệ tư vấn.
                    </span>
                  </label>
                  {fieldErrors.consentPersonalData && (
                    <p className="mt-1 text-xs text-rose-400">
                      {fieldErrors.consentPersonalData}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  className="w-full bg-indigo-600 hover:bg-indigo-500"
                >
                  Gửi đăng ký
                </Button>
              </form>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>© 2026 EduFlow. Nền tảng kết nối Nhà trường – Doanh nghiệp – Sinh viên.</div>
          <div className="flex items-center gap-4">
            <span>Chuẩn hóa • Minh bạch • Kết nối</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
