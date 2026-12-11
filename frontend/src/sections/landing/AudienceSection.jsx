import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Check, GraduationCap, School } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ROLE_SOLUTIONS } from '../../data/landingContent';
import { getRoleHomePath, useAuth } from '../../features/auth/AuthContext';

const ROLE_ICONS = {
  school: School,
  company: Building2,
  student: GraduationCap,
};

const ROLE_ENUM_MAP = {
  school: 'SCHOOL',
  company: 'COMPANY',
  student: 'STUDENT',
};

export function AudienceSection({ activeRoleId, onChangeRole }) {
  const { demoLogin } = useAuth();
  const navigate = useNavigate();
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [demoError, setDemoError] = useState('');

  const currentRole =
    ROLE_SOLUTIONS.find((r) => r.id === activeRoleId) || ROLE_SOLUTIONS[0];

  async function handleDemoRole() {
    setDemoError('');
    setLoadingDemo(true);
    try {
      const user = await demoLogin(ROLE_ENUM_MAP[currentRole.id]);
      navigate(getRoleHomePath(user.role));
    } catch (err) {
      setDemoError(
        err.message || 'Không thể đăng nhập tài khoản demo lúc này.'
      );
    } finally {
      setLoadingDemo(false);
    }
  }

  return (
    <section
      id="doi-tuong"
      className="py-16 lg:py-24 bg-slate-50 border-t border-slate-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Không gian làm việc chuyên biệt
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            Giao diện riêng cho từng đối tượng sử dụng
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-2">
            Chuyển đổi giữa 3 vai trò bên dưới để xem trước giao diện làm việc
            và trải nghiệm trực tiếp tài khoản demo.
          </p>
        </div>

        <div className="flex justify-center mb-8">
          <div
            className="inline-flex flex-wrap justify-center p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm gap-1"
            role="tablist"
            aria-label="Chọn giao diện đối tượng"
          >
            {ROLE_SOLUTIONS.map((role) => {
              const Icon = ROLE_ICONS[role.id];
              const active = role.id === activeRoleId;
              return (
                <button
                  key={role.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    onChangeRole(role.id);
                    setDemoError('');
                  }}
                  className={`inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{role.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-lg shadow-slate-200/50 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <Badge variant="warning">Tài khoản demo</Badge>
            <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
              {currentRole.label}
            </h3>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {currentRole.summary}
            </p>
            <div className="pt-2 space-y-2">
              <Button
                onClick={handleDemoRole}
                isLoading={loadingDemo}
                className="w-full sm:w-auto"
              >
                {currentRole.ctaLabel}
              </Button>
              {demoError && (
                <p className="text-xs text-rose-600">{demoError}</p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-slate-50 rounded-2xl border border-slate-200 p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-4">
              Các tác vụ chính trong ứng dụng
            </p>
            <ul className="space-y-3">
              {currentRole.tasks.map((task) => (
                <li
                  key={task}
                  className="flex items-start gap-3 text-sm text-slate-700"
                >
                  <Check
                    className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">{task}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
