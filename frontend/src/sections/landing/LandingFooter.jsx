import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Input } from '../../components/ui/Input';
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
    <footer id="lien-he" className="bg-white border-t border-slate-200 py-14 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <Logo to="/" />
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
              EduFlow – Một nền tảng, kết nối toàn diện nhà trường, doanh nghiệp
              và sinh viên.
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-600">
              <a href="#van-de" className="hover:text-primary">
                Vấn đề
              </a>
              <a href="#dinh-huong" className="hover:text-primary">
                Định hướng
              </a>
              <a href="#giai-phap" className="hover:text-primary">
                Giải pháp
              </a>
              <a href="#tinh-nang" className="hover:text-primary">
                Tính năng
              </a>
              <Link to="/login" className="hover:text-primary">
                Đăng nhập
              </Link>
              <Link to="/register" className="hover:text-primary">
                Đăng ký
              </Link>
            </div>
            <p className="text-xs text-slate-400 pt-4">
              © 2026 EduFlow. Nền tảng kết nối Nhà trường – Doanh nghiệp – Sinh viên.
            </p>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-background p-6 sm:p-8">
            <h3 className="font-display font-bold text-lg text-brand-text">
              Đăng ký tư vấn triển khai
            </h3>
            <p className="mt-1 text-sm text-slate-600 mb-5">
              Để lại thông tin đơn vị để nhận tư vấn và tài khoản dùng thử cho
              Khoa hoặc Doanh nghiệp.
            </p>

            {successMessage && (
              <div
                role="status"
                className="mb-4 rounded-xl border border-accent-700/20 bg-accent-50 px-4 py-3 flex items-start gap-2.5 text-sm text-accent-700"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Họ và tên"
                  name="leadFullName"
                  placeholder="Nguyễn Văn A"
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                  error={fieldErrors.fullName}
                />
                <Input
                  label="Email liên hệ"
                  name="leadEmail"
                  type="email"
                  placeholder="name@domain.vn"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  error={fieldErrors.email}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Số điện thoại"
                  name="leadPhone"
                  placeholder="0901234567"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  error={fieldErrors.phone}
                />
                <div>
                  <label
                    htmlFor="leadRoleType"
                    className="block text-sm font-medium text-brand-text mb-1.5"
                  >
                    Đơn vị của bạn
                  </label>
                  <select
                    id="leadRoleType"
                    value={form.roleType}
                    onChange={(e) =>
                      setForm({ ...form, roleType: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="SCHOOL">Nhà trường / Khoa</option>
                    <option value="COMPANY">Doanh nghiệp</option>
                    <option value="STUDENT">Sinh viên</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>
              </div>

              <Input
                label="Tên Trường / Khoa / Doanh nghiệp"
                name="leadOrg"
                placeholder="VD: Khoa CNTT – ĐH ABC"
                value={form.organizationName}
                onChange={(e) =>
                  setForm({ ...form, organizationName: e.target.value })
                }
                error={fieldErrors.organizationName}
              />

              <div>
                <label
                  htmlFor="leadMessage"
                  className="block text-sm font-medium text-brand-text mb-1.5"
                >
                  Nhu cầu trao đổi
                </label>
                <textarea
                  id="leadMessage"
                  rows={3}
                  placeholder="Mô tả ngắn nhu cầu quản lý hợp tác hoặc tuyển dụng thực tập..."
                  value={form.message}
                  onChange={(e) =>
                    setForm({ ...form, message: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {fieldErrors.message && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.message}
                  </p>
                )}
              </div>

              {/* Honeypot anti-spam (ẩn với người dùng) */}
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
                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.consentPersonalData}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        consentPersonalData: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                  />
                  <span>
                    Tôi đồng ý cho phép EduFlow thu thập và xử lý thông tin cá
                    nhân ở trên để liên hệ tư vấn.
                  </span>
                </label>
                {fieldErrors.consentPersonalData && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.consentPersonalData}
                  </p>
                )}
              </div>

              <Button type="submit" isLoading={isSubmitting}>
                Gửi đăng ký tư vấn
              </Button>
            </form>
          </div>
        </div>
      </div>
    </footer>
  );
}
