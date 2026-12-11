import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../../features/auth/AuthContext';
import {
  fetchAdminOrganizations,
  reviewAdminOrganization,
} from '../../../features/stage4/stage4Api';

const STATUS_BADGE = {
  PENDING: { label: 'Chờ duyệt', variant: 'warning' },
  APPROVED: { label: 'Đã duyệt', variant: 'success' },
  REJECTED: { label: 'Từ chối', variant: 'danger' },
};

export function AdminApprovalsPage() {
  const { user: currentUser } = useAuth();
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => setToast({ message, type });
  const [items, setItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadOrgs = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchAdminOrganizations(statusFilter);
      setItems(res.data?.items || []);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách tổ chức.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadOrgs();
  }, [loadOrgs]);

  async function handleReview(org, decision) {
    try {
      setBusyId(org.id);
      await reviewAdminOrganization(org.id, decision);
      showToast(
        decision === 'APPROVED'
          ? `Đã duyệt tổ chức ${org.name} và kích hoạt tài khoản đại diện.`
          : `Đã từ chối tổ chức ${org.name}.`,
        'success'
      );
      await loadOrgs();
    } catch (err) {
      showToast(err.message || 'Không thể xử lý yêu cầu duyệt.', 'error');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Duyệt tổ chức Nhà trường & Doanh nghiệp
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Khi duyệt tổ chức, các tài khoản đăng ký thuộc tổ chức đó sẽ được kích hoạt.
          </p>
        </div>

        <div className="flex gap-2">
          {[
            { value: 'PENDING', label: 'Chờ duyệt' },
            { value: 'APPROVED', label: 'Đã duyệt' },
            { value: 'REJECTED', label: 'Từ chối' },
            { value: '', label: 'Tất cả' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                statusFilter === tab.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {currentUser?.isDemo && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
          Bạn đang dùng tài khoản <strong>Admin demo</strong> (chỉ xem dữ liệu mẫu). Thao tác duyệt hoặc từ chối tổ chức bị vô hiệu hóa.
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="p-6 text-sm text-slate-500">Đang tải danh sách tổ chức...</Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="Không có tổ chức nào"
          description="Hiện không có yêu cầu tổ chức nào trong bộ lọc này."
        />
      ) : (
        <div className="grid gap-4">
          {items.map((org) => {
            const st = STATUS_BADGE[org.status] || {
              label: org.status,
              variant: 'neutral',
            };
            return (
              <Card key={org.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-bold text-slate-900">
                      {org.name}
                    </h3>
                    <Badge variant={org.type === 'SCHOOL' ? 'primary' : 'info'}>
                      {org.type === 'SCHOOL' ? 'Nhà trường' : 'Doanh nghiệp'}
                    </Badge>
                    <Badge variant={st.variant}>{st.label}</Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    Số tài khoản liên kết: {org._count?.users ?? 0} • Ngày tạo:{' '}
                    {new Date(org.createdAt).toLocaleDateString('vi-VN')}
                  </p>
                </div>

                {org.status === 'PENDING' && (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      disabled={currentUser?.isDemo || busyId === org.id}
                      onClick={() => handleReview(org, 'APPROVED')}
                    >
                      <CheckCircle2 className="w-4 h-4" /> Duyệt
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={currentUser?.isDemo || busyId === org.id}
                      onClick={() => handleReview(org, 'REJECTED')}
                    >
                      <XCircle className="w-4 h-4" /> Từ chối
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
