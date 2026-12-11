import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Building2, GraduationCap, School, ShieldCheck, Sparkles } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { CaptchaField } from '../../components/ui/CaptchaField';
import { getRoleHomePath, useAuth } from '../../features/auth/AuthContext';
import { loginSchema } from '../../features/auth/authSchemas';

const DEMO_ROLES = [
  {
    role: 'SCHOOL',
    label: 'Nhà trường',
    icon: School,
  },
  {
    role: 'COMPANY',
    label: 'Doanh nghiệp',
    icon: Building2,
  },
  {
    role: 'STUDENT',
    label: 'Sinh viên',
    icon: GraduationCap,
  },
  {
    role: 'ADMIN',
    label: 'Quản trị viên',
    icon: ShieldCheck,
  },
];

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname;

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaRefresh, setCaptchaRefresh] = useState(0);

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setFieldErrors({});

    const parsed = loginSchema.safeParse(form);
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
      const user = await login({
        ...parsed.data,
        captchaToken,
        captchaAnswer,
      });
      navigate(fromPath || getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      setServerError(err.message || 'Đăng nhập thất bại.');
      setCaptchaRefresh((n) => n + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDemoLogin(role) {
    setServerError('');
    setDemoLoadingRole(role);
    try {
      const user = await demoLogin(role);
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      setServerError(err.message || 'Không thể đăng nhập tài khoản demo.');
    } finally {
      setDemoLoadingRole(null);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Logo to="/" />
          <Link
            to="/register"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Đăng ký tài khoản
          </Link>
        </div>

        {/* Form chính */}
        <Card className="p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-display font-bold text-2xl text-brand-text">
              Đăng nhập
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Nhập email và mật khẩu để vào không gian làm việc của bạn.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@domain.edu.vn"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={fieldErrors.email}
            />

            <div>
              <Input
                label="Mật khẩu"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Nhập mật khẩu"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                error={fieldErrors.password}
              />
              <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                <span>Quên mật khẩu?</span>
                <Link
                  to="/forgot-password"
                  className="font-medium text-slate-600 hover:text-primary"
                >
                  Sắp ra mắt
                </Link>
              </div>
            </div>

            <CaptchaField
              value={captchaAnswer}
              onChange={setCaptchaAnswer}
              onTokenChange={setCaptchaToken}
              refreshTrigger={captchaRefresh}
            />

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Đăng nhập
            </Button>
          </form>
        </Card>

        {/* Khối tài khoản demo tách riêng bên dưới */}
        <Card className="p-5 bg-slate-50/80 border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-sm font-semibold text-brand-text inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-accent-700" aria-hidden="true" />
              Dùng thử nhanh không cần đăng ký
            </span>
            <Badge variant="warning">Tài khoản demo</Badge>
          </div>
          <p className="text-xs text-slate-600 mb-3">
            Chọn một vai trò dưới đây để trải nghiệm dữ liệu mẫu có sẵn:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DEMO_ROLES.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.role}
                  variant="outline"
                  size="sm"
                  isLoading={demoLoadingRole === item.role}
                  disabled={demoLoadingRole !== null && demoLoadingRole !== item.role}
                  onClick={() => handleDemoLogin(item.role)}
                  className="justify-center py-2.5"
                >
                  <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Button>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
