import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CalendarDays,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAuth } from '../features/auth/AuthContext';

const ROLE_LABELS = {
  SCHOOL: 'Nhà trường / Khoa',
  COMPANY: 'Doanh nghiệp',
  STUDENT: 'Sinh viên',
  ADMIN: 'Quản trị viên',
};

const NAV_ITEMS_BY_ROLE = {
  SCHOOL: [
    { to: '/app/school', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/app/school/partnerships', label: 'Hồ sơ hợp tác (MOU)', icon: FileText },
    { to: '/app/school/jobs', label: 'Kiểm duyệt tuyển dụng', icon: Briefcase },
    { to: '/app/school/events', label: 'Sự kiện & Điểm danh', icon: CalendarDays },
    { to: '/app/school/passports', label: 'Xác thực Skill Passport', icon: Award },
    { to: '/app/school/messages', label: 'Nhắn tin & Phòng họp', icon: MessageSquare },
    { to: '/app/school/reports', label: 'Báo cáo thống kê', icon: BarChart3 },
  ],
  COMPANY: [
    { to: '/app/company', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/app/company/partnerships', label: 'Hồ sơ hợp tác (MOU)', icon: FileText },
    { to: '/app/company/profile', label: 'Hồ sơ doanh nghiệp', icon: Building2 },
    { to: '/app/company/jobs', label: 'Tin tuyển dụng', icon: Briefcase },
    { to: '/app/company/events', label: 'Đề xuất sự kiện', icon: CalendarDays },
    { to: '/app/company/messages', label: 'Nhắn tin & Phòng họp', icon: Video },
  ],
  STUDENT: [
    { to: '/app/student', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/app/student/passport', label: 'Skill Passport', icon: Award },
    { to: '/app/student/jobs', label: 'Cơ hội thực tập', icon: Briefcase },
    { to: '/app/student/events', label: 'Sự kiện & Workshop', icon: CalendarDays },
  ],
  ADMIN: [
    { to: '/app/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/app/admin/users', label: 'Quản lý tài khoản', icon: Users },
    { to: '/app/admin/approvals', label: 'Duyệt tổ chức', icon: ShieldCheck },
  ],
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = NAV_ITEMS_BY_ROLE[user?.role] || [];

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
        <Logo to="/" size="sm" />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Đóng menu điều hướng"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-slate-100">
        <p className="text-xs font-medium text-slate-500">
          Vai trò hiện tại
        </p>
        <p className="mt-1 text-sm font-bold text-secondary">
          {ROLE_LABELS[user?.role] || user?.role}
        </p>
        {user?.organization?.name && (
          <p className="mt-0.5 text-xs text-slate-500 truncate">
            {user.organization.name}
          </p>
        )}
        {user?.isDemo && (
          <Badge variant="warning" className="mt-2">
            Tài khoản demo
          </Badge>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu ứng dụng">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-light-blue text-primary font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-brand-text'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200">
        <Button
          variant="ghost"
          className="w-full justify-start text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Đăng xuất
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-brand-text">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-primary transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Về trang chủ EduFlow</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-brand-text leading-tight">
                {user?.fullName}
              </p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-light-blue text-primary font-display font-bold text-sm flex items-center justify-center border border-primary/20">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'E'}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
