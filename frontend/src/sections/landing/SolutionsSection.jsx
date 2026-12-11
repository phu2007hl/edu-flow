import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Check, GraduationCap, School } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Reveal } from '../../components/ui/Reveal';
import { PILOT_KPIS, ROLE_SOLUTIONS } from '../../data/landingContent';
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

export function SolutionsSection() {
  const { demoLogin } = useAuth();
  const navigate = useNavigate();
  const [activeRoleId, setActiveRoleId] = useState('school');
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
      id="giai-phap"
      className="py-16 lg:py-24 bg-white border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-xl space-y-3">
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-brand-text tracking-tight">
                Không gian làm việc theo từng vai trò
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Mỗi nhóm người dùng có danh sách công việc và quyền truy cập
                riêng biệt.
              </p>
            </div>

            <div
              className="inline-flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl"
              role="tablist"
              aria-label="Chọn vai trò sử dụng"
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
                      setActiveRoleId(role.id);
                      setDemoError('');
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                      active
                        ? 'bg-white text-primary shadow-xs'
                        : 'text-slate-600 hover:text-brand-text'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{role.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-background p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <Badge variant="warning">Tài khoản demo sẵn sàng</Badge>
              <h3 className="font-display font-bold text-xl sm:text-2xl text-brand-text">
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

            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
              <p className="text-xs font-bold text-secondary mb-4">
                Các tác vụ chính trong ứng dụng
              </p>
              <ul className="space-y-3">
                {currentRole.tasks.map((task) => (
                  <li key={task} className="flex items-start gap-3 text-sm text-slate-700">
                    <Check
                      className="w-4 h-4 text-accent-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{task}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>

        {/* KPI thí điểm trung thực (không bịa số liệu) */}
        <Reveal>
          <div className="pt-6 border-t border-slate-200">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {PILOT_KPIS.map((kpi) => (
                <div key={kpi.label} className="space-y-1">
                  <div className="font-display font-extrabold text-3xl text-slate-400">
                    {kpi.value}
                  </div>
                  <div className="text-sm font-semibold text-brand-text">
                    {kpi.label}
                  </div>
                  <div className="text-xs text-slate-500">{kpi.note}</div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
