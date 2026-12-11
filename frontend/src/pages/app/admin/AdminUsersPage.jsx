import { useCallback, useEffect, useState } from 'react';
import { Lock, Search, Unlock, Users } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../../features/auth/AuthContext';
import {
  fetchAdminUsers,
  updateAdminUserRole,
  updateAdminUserStatus,
} from '../../../features/stage4/stage4Api';

const STATUS_BADGE = {
  ACTIVE: { label: 'Hoạt động', variant: 'success' },
  PENDING: { label: 'Chờ duyệt', variant: 'warning' },
  LOCKED: { label: 'Đã khóa', variant: 'danger' },
};

const ROLE_OPTIONS = [
  { value: 'STUDENT', label: 'Sinh viên' },
  { value: 'SCHOOL', label: 'Nhà trường / Khoa' },
  { value: 'COMPANY', label: 'Doanh nghiệp' },
  { value: 'ADMIN', label: 'Quản trị viên' },
];

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => setToast({ message, type });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchAdminUsers({
        q: q.trim(),
        role: roleFilter,
        status: statusFilter,
      });
      setItems(res.data?.items || []);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách tài khoản.');
    } finally {
      setLoading(false);
    }
  }, [q, roleFilter, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleToggleLock(target) {
    const nextStatus = target.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED';
    try {
      setBusyId(target.id);
      await updateAdminUserStatus(target.id, nextStatus);
      showToast(
        nextStatus === 'LOCKED'
          ? `Đã khóa tài khoản ${target.fullName}.`
          : `Đã mở khóa tài khoản ${target.fullName}.`,
        'success'
      );
      await loadUsers();
    } catch (err) {
      showToast(err.message || 'Không thể cập nhật trạng thái.', 'error');
    } finally {
      setBusyId('');
    }
  }

  async function handleRoleChange(target, nextRole) {
    if (nextRole === target.role) return;
    try {
      setBusyId(target.id);
      await updateAdminUserRole(target.id, nextRole);
      showToast(`Đã cập nhật vai trò cho ${target.fullName}.`, 'success');
      await loadUsers();
    } catch (err) {
      showToast(err.message || 'Không thể cập nhật vai trò.', 'error');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Quản lý tài khoản
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Tìm kiếm, khóa/mở khóa và điều chỉnh vai trò tài khoản trên hệ thống EduFlow.
        </p>
      </div>

      {currentUser?.isDemo && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
          Bạn đang dùng tài khoản <strong>Admin demo</strong> (chỉ xem dữ liệu mẫu). Các thao tác khóa/mở khóa và đổi vai trò bị vô hiệu hóa để không ảnh hưởng tới hệ thống.
        </div>
      )}

      <Card className="p-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên hoặc email..."
              aria-label="Tìm theo tên hoặc email"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Lọc theo vai trò"
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Tất cả vai trò</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Lọc theo trạng thái"
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Hoạt động</option>
            <option value="PENDING">Chờ duyệt</option>
            <option value="LOCKED">Đã khóa</option>
          </select>
        </div>
      </Card>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="p-6 text-sm text-slate-500">Đang tải danh sách tài khoản...</Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Không có tài khoản phù hợp"
          description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Người dùng</th>
                  <th className="px-4 py-3">Tổ chức / Trường</th>
                  <th className="px-4 py-3">Vai trò</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const st = STATUS_BADGE[item.status] || {
                    label: item.status,
                    variant: 'neutral',
                  };
                  const isSelf = item.id === currentUser?.id;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {item.fullName}{' '}
                          {item.isDemo && (
                            <Badge variant="warning" className="ml-1">
                              Demo
                            </Badge>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">{item.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {item.organization?.name || item.schoolNameInput || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={item.role}
                          disabled={isSelf || currentUser?.isDemo || busyId === item.id}
                          onChange={(e) => handleRoleChange(item, e.target.value)}
                          aria-label={`Vai trò của ${item.fullName}`}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white disabled:opacity-60"
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant={item.status === 'LOCKED' ? 'secondary' : 'outline'}
                          disabled={isSelf || currentUser?.isDemo || busyId === item.id}
                          onClick={() => handleToggleLock(item)}
                        >
                          {item.status === 'LOCKED' ? (
                            <>
                              <Unlock className="w-3.5 h-3.5" /> Mở khóa
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" /> Khóa
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
