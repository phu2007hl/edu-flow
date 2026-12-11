import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CalendarDays,
  FileText,
  Mail,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../features/auth/AuthContext';
import {
  fetchAdminOverview,
  fetchCompanyOverview,
  fetchSchoolOverview,
  fetchStudentOverview,
} from '../../features/stage4/stage4Api';

const ROLE_CONFIG = {
  SCHOOL: {
    title: 'Bảng điều khiển Nhà trường / Khoa',
    subtitle: 'Theo dõi hồ sơ hợp tác MOU, duyệt tin tuyển dụng, sự kiện và xác thực sinh viên.',
    fetcher: fetchSchoolOverview,
    cards: (s) => [
      { label: 'Hồ sơ hợp tác (MOU)', value: s.partnershipsCount ?? 0, icon: FileText, to: '/app/school/partnerships' },
      { label: 'Tin chờ kiểm duyệt', value: s.pendingJobsCount ?? 0, icon: Briefcase, to: '/app/school/jobs' },
      { label: 'Sự kiện & Workshop', value: s.eventsCount ?? 0, icon: CalendarDays, to: '/app/school/events' },
      { label: 'Skill Passport chờ duyệt', value: s.pendingPassportCount ?? 0, icon: Award, to: '/app/school/passports' },
      { label: 'Sinh viên đã xác minh', value: s.verifiedStudentsCount ?? 0, icon: UserCheck, to: '/app/school/students' },
    ],
  },
  COMPANY: {
    title: 'Bảng điều khiển Doanh nghiệp',
    subtitle: 'Quản lý tin tuyển dụng, ứng viên thực tập, sự kiện đồng tổ chức và kết nối Nhà trường.',
    fetcher: fetchCompanyOverview,
    cards: (s) => [
      { label: 'Tin tuyển dụng đã đăng', value: s.jobsCount ?? 0, icon: Briefcase, to: '/app/company/jobs' },
      { label: 'Tin đã được duyệt', value: s.approvedJobsCount ?? 0, icon: ShieldCheck, to: '/app/company/jobs' },
      { label: 'Hồ sơ ứng tuyển nhận được', value: s.applicationsCount ?? 0, icon: Users, to: '/app/company/jobs' },
      { label: 'Hồ sơ hợp tác (MOU)', value: s.partnershipsCount ?? 0, icon: FileText, to: '/app/company/partnerships' },
    ],
  },
  STUDENT: {
    title: 'Không gian Sinh viên',
    subtitle: 'Xây dựng Skill Passport đã xác thực, ứng tuyển thực tập và tham gia sự kiện nghề nghiệp.',
    fetcher: fetchStudentOverview,
    cards: (s) => [
      { label: 'Đơn đã ứng tuyển', value: s.applicationsCount ?? 0, icon: Briefcase, to: '/app/student/jobs' },
      { label: 'Đơn được chấp nhận', value: s.acceptedCount ?? 0, icon: ShieldCheck, to: '/app/student/jobs' },
      { label: 'Sự kiện đã đăng ký', value: s.registrationsCount ?? 0, icon: CalendarDays, to: '/app/student/events' },
      { label: 'Minh chứng Skill Passport', value: s.passportItemsCount ?? 0, icon: Award, to: '/app/student/passport' },
    ],
  },
  ADMIN: {
    title: 'Quản trị hệ thống EduFlow',
    subtitle: 'Quản lý tài khoản, phê duyệt tổ chức Nhà trường / Doanh nghiệp và theo dõi Lead tư vấn.',
    fetcher: fetchAdminOverview,
    cards: (s) => [
      { label: 'Tổng số tài khoản', value: s.totalUsers ?? 0, icon: Users, to: '/app/admin/users' },
      { label: 'Tổ chức chờ duyệt', value: s.pendingOrgs ?? 0, icon: ShieldCheck, to: '/app/admin/approvals' },
      { label: 'Tổng tổ chức', value: s.totalOrgs ?? 0, icon: Building2, to: '/app/admin/approvals' },
      { label: 'Lead tư vấn', value: s.totalLeads ?? 0, icon: Mail, to: '/app/admin/leads' },
    ],
  },
};

export function RoleOverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const config = ROLE_CONFIG[user?.role] || ROLE_CONFIG.STUDENT;

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await config.fetcher();
        if (!mounted) return;
        setStats(res.data?.stats || res.data || {});
      } catch (err) {
        if (!mounted) return;
        setError(err.message || 'Không thể tải dữ liệu tổng quan.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [config]);

  const cards = stats ? config.cards(stats) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {config.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{config.subtitle}</p>
        </div>
        {user?.isDemo && <Badge variant="warning">Tài khoản demo</Badge>}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse p-5"
            />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.label} to={item.to} className="group block">
                <Card className="p-5 h-full hover:border-indigo-300 hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <ArrowRight
                      className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-4 text-2xl font-display font-extrabold text-slate-900">
                    {item.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {item.label}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
