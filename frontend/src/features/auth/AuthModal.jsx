import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  GraduationCap,
  Info,
  School,
  ShieldCheck,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { CaptchaField } from '../../components/ui/CaptchaField';
import { getRoleHomePath, useAuth } from './AuthContext';
import { loginSchema, registerSchema } from './authSchemas';
import { apiRequest } from '../../services/api';

const DEMO_ROLES = [
  { role: 'SCHOOL', label: 'Nhà trường', icon: School },
  { role: 'COMPANY', label: 'Doanh nghiệp', icon: Building2 },
  { role: 'STUDENT', label: 'Sinh viên', icon: GraduationCap },
  { role: 'ADMIN', label: 'Quản trị', icon: ShieldCheck },
];

const REGISTER_ROLES = [
  { value: 'STUDENT', label: 'Sinh viên', icon: GraduationCap },
  { value: 'SCHOOL', label: 'Nhà trường', icon: School },
  { value: 'COMPANY', label: 'Doanh nghiệp', icon: Building2 },
];

export function AuthModal({ isOpen, initialMode = 'login', onClose }) {
  const { login, demoLogin, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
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
  const [demoLoadingRole, setDemoLoadingRole] = useState(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaRefresh, setCaptchaRefresh] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setFieldErrors({});
      setServerError('');
      setPendingMessage('');
      setCaptchaRefresh((n) => n + 1);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    apiRequest('/auth/schools', {}, { skipAuthRefresh: true })
      .then((res) => {
        setSchools(res.data?.items || []);
      })
      .catch(() => {});
  }, [isOpen]);

  async function handleDemo(role) {
    setServerError('');
    setDemoLoadingRole(role);
    try {
      const user = await demoLogin(role);
      onClose();
      navigate(getRoleHomePath(user.role));
    } catch (err) {
      setServerError(err.message || 'Không thể đăng nhập tài khoản demo.');
    } finally {
      setDemoLoadingRole(null);
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setServerError('');
    setFieldErrors({});
    const parsed = loginSchema.safeParse(loginForm);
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
      const user = await login({
        ...parsed.data,
        captchaToken,
        captchaAnswer,
      });
      onClose();
      navigate(getRoleHomePath(user.role));
    } catch (err) {
      setServerError(err.message || 'Đăng nhập thất bại.');
      setCaptchaRefresh((n) => n + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setServerError('');
    setFieldErrors({});
    setPendingMessage('');

    const parsed = registerSchema.safeParse(regForm);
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
      const { confirmPassword: _confirm, ...payload } = parsed.data;
      const res = await register({
        ...payload,
        captchaToken,
        captchaAnswer,
      });
      if (res.requiresApproval) {
        setPendingMessage(res.message);
      } else {
        onClose();
        navigate(getRoleHomePath(res.data.user.role));
      }
    } catch (err) {
      setServerError(err.message || 'Đăng ký thất bại.');
      setCaptchaRefresh((n) => n + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  const requiresOrgApproval =
    regForm.role === 'SCHOOL' || regForm.role === 'COMPANY';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'login' ? 'Đăng nhập EduFlow' : 'Đăng ký tài khoản EduFlow'}
      maxWidth={mode === 'login' ? 'max-w-md' : 'max-w-lg'}
    >
      <div className="space-y-5">
        {/* Switcher Đăng nhập / Đăng ký */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setFieldErrors({});
              setServerError('');
              setPendingMessage('');
            }}
            className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
              mode === 'login'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setFieldErrors({});
              setServerError('');
              setPendingMessage('');
            }}
            className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
              mode === 'register'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đăng ký tài khoản
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {serverError}
          </div>
        )}

        {mode === 'login' ? (
          <>
            <form onSubmit={handleLoginSubmit} className="space-y-3.5" noValidate>
              <Input
                label="Email"
                name="modalEmail"
                type="email"
                placeholder="name@domain.edu.vn"
                value={loginForm.email}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, email: e.target.value })
                }
                error={fieldErrors.email}
              />
              <Input
                label="Mật khẩu"
                name="modalPassword"
                type="password"
                placeholder="Nhập mật khẩu"
                value={loginForm.password}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, password: e.target.value })
                }
                error={fieldErrors.password}
              />
              <CaptchaField
                value={captchaAnswer}
                onChange={setCaptchaAnswer}
                onTokenChange={setCaptchaToken}
                refreshTrigger={captchaRefresh}
              />

              <Button type="submit" className="w-full" isLoading={isSubmitting}>
                Đăng nhập vào cổng thông tin
              </Button>
            </form>

            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-2 text-slate-400">
                  hoặc trải nghiệm nhanh
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">
                  Chọn vai trò dùng thử
                </span>
                <Badge variant="warning">Tài khoản demo</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ROLES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Button
                      key={item.role}
                      variant="outline"
                      size="sm"
                      isLoading={demoLoadingRole === item.role}
                      disabled={
                        demoLoadingRole !== null &&
                        demoLoadingRole !== item.role
                      }
                      onClick={() => handleDemo(item.role)}
                      className="justify-center border-indigo-200 bg-indigo-50/60 hover:bg-indigo-100 text-indigo-700"
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
          </>
        ) : pendingMessage ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-sm text-slate-900">
                  Đã tiếp nhận hồ sơ đăng ký
                </p>
                <p className="mt-1 text-xs text-slate-700">{pendingMessage}</p>
              </div>
            </div>
            <Button
              size="sm"
              className="w-full"
              onClick={() => {
                setMode('login');
                setPendingMessage('');
              }}
            >
              Chuyển sang Đăng nhập
            </Button>
          </div>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5" noValidate>
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                1. Chọn vai trò sử dụng
              </span>
              <div className="grid grid-cols-3 gap-2">
                {REGISTER_ROLES.map((opt) => {
                  const Icon = opt.icon;
                  const active = regForm.role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRegForm({ ...regForm, role: opt.value })}
                      className={`flex flex-col items-center gap-1 px-2.5 py-2.5 rounded-xl border text-xs font-semibold transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {requiresOrgApproval && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-900">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Tài khoản{' '}
                  <strong>
                    {regForm.role === 'SCHOOL' ? 'Nhà trường' : 'Doanh nghiệp'}
                  </strong>{' '}
                  cần Quản trị viên duyệt trước khi đăng nhập.
                </span>
              </div>
            )}

            {requiresOrgApproval && (
              <Input
                label={
                  regForm.role === 'SCHOOL'
                    ? 'Tên Nhà trường / Khoa'
                    : 'Tên Doanh nghiệp'
                }
                name="modalOrgName"
                placeholder="VD: Khoa CNTT – Trường ĐH..."
                value={regForm.organizationName}
                onChange={(e) =>
                  setRegForm({ ...regForm, organizationName: e.target.value })
                }
                error={fieldErrors.organizationName}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Họ và tên"
                name="modalFullName"
                placeholder="Nguyễn Văn A"
                value={regForm.fullName}
                onChange={(e) =>
                  setRegForm({ ...regForm, fullName: e.target.value })
                }
                error={fieldErrors.fullName}
              />
              <Input
                label="Email"
                name="modalRegEmail"
                type="email"
                placeholder="name@domain.vn"
                value={regForm.email}
                onChange={(e) =>
                  setRegForm({ ...regForm, email: e.target.value })
                }
                error={fieldErrors.email}
              />
            </div>

            {regForm.role === 'STUDENT' && (
              <div>
                <Input
                  label="Trường đang theo học"
                  name="modalStudentSchoolName"
                  list="modal-approved-schools-list"
                  placeholder="Nhập tên trường của bạn (hoặc chọn gợi ý)"
                  value={regForm.schoolName}
                  onChange={(e) =>
                    setRegForm({ ...regForm, schoolName: e.target.value })
                  }
                  error={fieldErrors.schoolName}
                />
                {schools.length > 0 && (
                  <datalist id="modal-approved-schools-list">
                    {schools.map((s) => (
                      <option key={s.id} value={s.name} />
                    ))}
                  </datalist>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Mật khẩu"
                name="modalRegPassword"
                type="password"
                placeholder="Tối thiểu 8 ký tự"
                value={regForm.password}
                onChange={(e) =>
                  setRegForm({ ...regForm, password: e.target.value })
                }
                error={fieldErrors.password}
              />
              <Input
                label="Xác nhận mật khẩu"
                name="modalRegConfirm"
                type="password"
                placeholder="Nhập lại mật khẩu"
                value={regForm.confirmPassword}
                onChange={(e) =>
                  setRegForm({ ...regForm, confirmPassword: e.target.value })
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
      </div>
    </Modal>
  );
}
