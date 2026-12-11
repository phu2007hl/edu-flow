import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCheck,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  ShieldCheck,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../features/auth/AuthContext';
import { apiRequest } from '../services/api';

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
    { to: '/app/school/students', label: 'Xác minh sinh viên', icon: UserCheck },
    { to: '/app/school/passports', label: 'Xác thực Skill Passport', icon: Award },
    { to: '/app/school/messages', label: 'Nhắn tin & Phòng họp', icon: MessageSquare, hasUnreadBadge: true },
    { to: '/app/school/reports', label: 'Báo cáo thống kê', icon: BarChart3 },
  ],
  COMPANY: [
    { to: '/app/company', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/app/company/partnerships', label: 'Hồ sơ hợp tác (MOU)', icon: FileText },
    { to: '/app/company/profile', label: 'Hồ sơ doanh nghiệp', icon: Building2 },
    { to: '/app/company/jobs', label: 'Tin tuyển dụng', icon: Briefcase },
    { to: '/app/company/events', label: 'Đề xuất sự kiện', icon: CalendarDays },
    { to: '/app/company/messages', label: 'Nhắn tin & Phòng họp', icon: Video, hasUnreadBadge: true },
  ],
  STUDENT: [
    { to: '/app/student', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/app/student/passport', label: 'Skill Passport', icon: Award },
    { to: '/app/student/jobs', label: 'Cơ hội thực tập', icon: Briefcase },
    { to: '/app/student/events', label: 'Sự kiện & Workshop', icon: CalendarDays },
    { to: '/app/student/messages', label: 'Nhắn tin & Phòng họp', icon: MessageSquare, hasUnreadBadge: true },
  ],
  ADMIN: [
    { to: '/app/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/app/admin/users', label: 'Quản lý tài khoản', icon: Users },
    { to: '/app/admin/approvals', label: 'Duyệt tổ chức', icon: ShieldCheck },
    { to: '/app/admin/leads', label: 'Lead tư vấn', icon: Mail },
  ],
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const notifRef = useRef(null);

  const navItems = NAV_ITEMS_BY_ROLE[user?.role] || [];

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;
    try {
      setNotifLoading(true);
      const [notifRes, msgRes] = await Promise.all([
        apiRequest('/notifications'),
        user.role !== 'ADMIN'
          ? apiRequest('/messages/unread-count').catch(() => null)
          : Promise.resolve(null),
      ]);
      setNotifications(notifRes.data?.items || []);
      setUnreadCount(notifRes.data?.unreadCount || 0);
      if (msgRes?.data) {
        setUnreadMsgCount(msgRes.data.unreadCount || 0);
      }
    } catch {
      // Bỏ qua lỗi polling thông báo nhẹ
    } finally {
      setNotifLoading(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    fetchNotifications().catch(() => {});
    const timer = setInterval(() => {
      fetchNotifications().catch(() => {});
    }, 30000);
    return () => clearInterval(timer);
  }, [fetchNotifications]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setNotifOpen(false);
      }
    }
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  async function handleMarkRead(id) {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  }

  async function handleMarkAllRead() {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }

  async function handleLogout() {
    await logout();
    await navigate('/');
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-300 border-r border-slate-800">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
        <Logo to="/" size="sm" dark />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Đóng menu điều hướng"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-slate-800 bg-slate-900/60">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Vai trò hiện tại
        </p>
        <p className="mt-1 text-sm font-bold text-white">
          {ROLE_LABELS[user?.role] || user?.role}
        </p>
        {user?.organization?.name && (
          <p className="mt-0.5 text-xs text-slate-400 truncate">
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
                    ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              {item.hasUnreadBadge && unreadMsgCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none">
                  {unreadMsgCount > 99 ? '99+' : unreadMsgCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800">
        <button
          type="button"
          onClick={() => {
            handleLogout().catch(() => {});
          }}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-800">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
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
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Về trang chủ EduFlow</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  if (next) fetchNotifications().catch(() => {});
                }}
                className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-indigo-600 transition focus:outline-none focus:ring-2 focus:ring-indigo-500"
                aria-label="Thông báo"
                aria-expanded={notifOpen}
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Thông báo ({unreadCount} chưa đọc)
                    </h3>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          handleMarkAllRead().catch(() => {});
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Đọc tất cả
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifLoading && notifications.length === 0 && (
                      <p className="p-4 text-xs text-slate-500 text-center">
                        Đang tải thông báo...
                      </p>
                    )}
                    {!notifLoading && notifications.length === 0 && (
                      <p className="p-6 text-xs text-slate-500 text-center">
                        Chưa có thông báo nào.
                      </p>
                    )}
                    {notifications.length > 0 &&
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (!item.isRead) handleMarkRead(item.id).catch(() => {});
                            if (item.link) {
                              setNotifOpen(false);
                              Promise.resolve(navigate(item.link)).catch(() => {});
                            }
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition ${
                            item.isRead ? 'bg-white' : 'bg-indigo-50/50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900">
                              {item.title}
                            </p>
                            {!item.isRead && (
                              <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0 mt-1" />
                            )}
                          </div>
                          {item.body && (
                            <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                              {item.body}
                            </p>
                          )}
                          <p className="mt-1 text-[10px] text-slate-400">
                            {new Date(item.createdAt).toLocaleString('vi-VN')}
                          </p>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-900 leading-tight">
                {user?.fullName}
              </p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-600 font-display font-bold text-sm flex items-center justify-center border border-indigo-200">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'E'}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
