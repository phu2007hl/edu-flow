import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, GraduationCap, School } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { getRoleHomePath, useAuth } from '../../features/auth/AuthContext';
import { registerSchema } from '../../features/auth/authSchemas';

const ROLE_OPTIONS = [
  { value: 'STUDENT', label: 'Sinh viên', icon: GraduationCap },
  { value: 'SCHOOL', label: 'Nhà trường', icon: School },
  { value: 'COMPANY', label: 'Doanh nghiệp', icon: Building2 },
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: 'STUDENT',
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    organizationName: '',
    studentCode: '',
    major: '',
    cohort: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [pendingMessage, setPendingMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setFieldErrors({});
    setPendingMessage('');

    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors = {};
      for (const issue of parsed.error.issues) {
        nextErrors[issue.path[0]] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const { confirmPassword: _confirm, ...payload } = parsed.data;
      const res = await register(payload);
      if (res.requiresApproval) {
        setPendingMessage(res.message);
      } else {
        navigate(getRoleHomePath(res.data.user.role), { replace: true });
      }
    } catch (err) {
      setServerError(err.message || 'Đăng ký thất bại.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="max-w-lg w-full mx-auto">
        <div className="flex justify-center mb-6">
          <Logo to="/" />
        </div>

        <Card className="p-6 sm:p-8">
          <div className="text-center mb-6">
            <h1 className="font-display font-bold text-2xl text-brand-text">
              Đăng ký tài khoản EduFlow
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Chọn vai trò phù hợp để bắt đầu kết nối trên nền tảng.
            </p>
          </div>

          {pendingMessage ? (
            <div className="rounded-2xl border border-accent/30 bg-accent-50 p-6 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-accent-600 mx-auto" aria-hidden="true" />
              <h2 className="font-display font-bold text-lg text-brand-text">
                Đã tiếp nhận đăng ký
              </h2>
              <p className="text-sm text-slate-600">{pendingMessage}</p>
              <Link to="/login" className="inline-block">
                <Button>Quay lại trang Đăng nhập</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {serverError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                  {serverError}
                </div>
              )}

              <div>
                <span className="block text-sm font-medium text-brand-text mb-2">
                  Bạn là
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = form.role === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setForm({ ...form, role: opt.value })}
                        className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition ${
                          active
                            ? 'border-primary bg-light-blue text-primary'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {(form.role === 'SCHOOL' || form.role === 'COMPANY') && (
                <Input
                  label={
                    form.role === 'SCHOOL'
                      ? 'Tên Nhà trường / Khoa'
                      : 'Tên Doanh nghiệp'
                  }
                  name="organizationName"
                  placeholder={
                    form.role === 'SCHOOL'
                      ? 'VD: Khoa CNTT – Trường ĐH ABC'
                      : 'VD: Công ty Cổ phần Công nghệ XYZ'
                  }
                  value={form.organizationName}
                  onChange={(e) =>
                    setForm({ ...form, organizationName: e.target.value })
                  }
                  error={fieldErrors.organizationName}
                  hint="Tài khoản tổ chức sẽ được Quản trị viên xác minh trước khi kích hoạt."
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Họ và tên"
                  name="fullName"
                  placeholder="Nguyễn Văn A"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  error={fieldErrors.fullName}
                />
                <Input
                  label="Số điện thoại"
                  name="phone"
                  placeholder="0901234567"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  error={fieldErrors.phone}
                />
              </div>

              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@domain.vn"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={fieldErrors.email}
              />

              {form.role === 'STUDENT' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Mã sinh viên"
                    name="studentCode"
                    placeholder="SV2026..."
                    value={form.studentCode}
                    onChange={(e) =>
                      setForm({ ...form, studentCode: e.target.value })
                    }
                  />
                  <Input
                    label="Ngành học"
                    name="major"
                    placeholder="CNTT"
                    value={form.major}
                    onChange={(e) => setForm({ ...form, major: e.target.value })}
                  />
                  <Input
                    label="Khóa"
                    name="cohort"
                    placeholder="K2023"
                    value={form.cohort}
                    onChange={(e) => setForm({ ...form, cohort: e.target.value })}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Mật khẩu"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Tối thiểu 8 ký tự"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  error={fieldErrors.password}
                />
                <Input
                  label="Xác nhận mật khẩu"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu"
                  value={form.confirmPassword}
                  onChange={(e) =>
                    setForm({ ...form, confirmPassword: e.target.value })
                  }
                  error={fieldErrors.confirmPassword}
                />
              </div>

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Tạo tài khoản
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-500">
            Đã có tài khoản?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Đăng nhập
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
