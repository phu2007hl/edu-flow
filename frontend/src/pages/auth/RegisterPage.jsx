import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, GraduationCap, Info, School } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { CaptchaField } from '../../components/ui/CaptchaField';
import { getRoleHomePath, useAuth } from '../../features/auth/AuthContext';
import { registerSchema } from '../../features/auth/authSchemas';
import { apiRequest } from '../../services/api';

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
    schoolName: '',
    major: '',
    cohort: '',
  });
  const [schools, setSchools] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [pendingMessage, setPendingMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaRefresh, setCaptchaRefresh] = useState(0);

  useEffect(() => {
    apiRequest('/auth/schools', {}, { skipAuthRefresh: true })
      .then((res) => {
        setSchools(res.data?.items || []);
      })
      .catch(() => {});
  }, []);

  const requiresOrgApproval =
    form.role === 'SCHOOL' || form.role === 'COMPANY';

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
      const res = await register({
        ...payload,
        captchaToken,
        captchaAnswer,
      });
      if (res.requiresApproval) {
        setPendingMessage(res.message);
      } else {
        navigate(getRoleHomePath(res.data.user.role), { replace: true });
      }
    } catch (err) {
      setServerError(err.message || 'Đăng ký thất bại.');
      setCaptchaRefresh((n) => n + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-lg w-full mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Logo to="/" />
          <Link
            to="/login"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Đăng nhập
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-display font-bold text-2xl text-brand-text">
              Đăng ký tài khoản
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Bước 1: Chọn vai trò của bạn. Bước 2: Điền thông tin tài khoản.
            </p>
          </div>

          {pendingMessage ? (
            <div className="rounded-xl border border-accent-700/20 bg-accent-50 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="w-6 h-6 text-accent-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-display font-bold text-base text-brand-text">
                    Đã tiếp nhận hồ sơ đăng ký
                  </h2>
                  <p className="mt-1 text-sm text-slate-700">{pendingMessage}</p>
                </div>
              </div>
              <Link to="/login" className="block">
                <Button className="w-full">Quay lại trang Đăng nhập</Button>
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
                  1. Chọn vai trò sử dụng
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = form.role === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setForm({ ...form, role: opt.value })}
                        className={`flex sm:flex-col items-center justify-start sm:justify-center gap-2 sm:gap-1.5 px-3.5 py-3 rounded-xl border text-xs font-semibold transition ${
                          active
                            ? 'border-primary bg-light-blue text-primary'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {requiresOrgApproval && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
                  <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Tài khoản <strong>{form.role === 'SCHOOL' ? 'Nhà trường' : 'Doanh nghiệp'}</strong> cần được Quản trị viên xác minh và phê duyệt trước khi đăng nhập vào hệ thống.
                  </span>
                </div>
              )}

              {requiresOrgApproval && (
                <Input
                  label={
                    form.role === 'SCHOOL'
                      ? 'Tên Nhà trường / Khoa'
                      : 'Tên Doanh nghiệp'
                  }
                  name="organizationName"
                  placeholder={
                    form.role === 'SCHOOL'
                      ? 'VD: Khoa CNTT – Trường ĐH Công nghệ'
                      : 'VD: Công ty Cổ phần Công nghệ XYZ'
                  }
                  value={form.organizationName}
                  onChange={(e) =>
                    setForm({ ...form, organizationName: e.target.value })
                  }
                  error={fieldErrors.organizationName}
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
                <>
                  <div>
                    <Input
                      label="Trường đang theo học"
                      name="schoolName"
                      list="approved-schools-list"
                      placeholder="Nhập tên trường của bạn (hoặc chọn gợi ý)"
                      value={form.schoolName}
                      onChange={(e) =>
                        setForm({ ...form, schoolName: e.target.value })
                      }
                      error={fieldErrors.schoolName}
                    />
                    {schools.length > 0 && (
                      <datalist id="approved-schools-list">
                        {schools.map((s) => (
                          <option key={s.id} value={s.name} />
                        ))}
                      </datalist>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Mã sinh viên"
                    name="studentCode"
                    placeholder="SV2026..."
                    value={form.studentCode}
                    onChange={(e) =>
                      setForm({ ...form, studentCode: e.target.value })
                    }
                    error={fieldErrors.studentCode}
                  />
                  <Input
                    label="Ngành học"
                    name="major"
                    placeholder="CNTT"
                    value={form.major}
                    onChange={(e) => setForm({ ...form, major: e.target.value })}
                    error={fieldErrors.major}
                  />
                  <Input
                    label="Khóa"
                    name="cohort"
                    placeholder="K2023"
                    value={form.cohort}
                    onChange={(e) => setForm({ ...form, cohort: e.target.value })}
                    error={fieldErrors.cohort}
                  />
                  </div>
                </>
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

              <CaptchaField
                value={captchaAnswer}
                onChange={setCaptchaAnswer}
                onTokenChange={setCaptchaToken}
                refreshTrigger={captchaRefresh}
              />

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Tạo tài khoản
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
