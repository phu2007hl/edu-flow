import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useAuth } from '../../../features/auth/AuthContext';
import { fetchAdminLeads } from '../../../features/stage4/stage4Api';

const ROLE_LABELS = {
  SCHOOL: 'Nhà trường',
  COMPANY: 'Doanh nghiệp',
  STUDENT: 'Sinh viên',
  OTHER: 'Khác',
};

export function AdminLeadsPage() {
  const { user: currentUser } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        const res = await fetchAdminLeads();
        if (mounted) setItems(res.data?.items || []);
      } catch (err) {
        if (mounted) setError(err.message || 'Không thể tải danh sách Lead tư vấn.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Lead đăng ký tư vấn
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Danh sách tổ chức và cá nhân gửi yêu cầu tư vấn từ trang chủ EduFlow.
        </p>
      </div>

      {currentUser?.isDemo && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
          Tài khoản <strong>Admin demo</strong> không hiển thị thông tin Lead tư vấn thực tế để bảo vệ dữ liệu khách hàng.
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="p-6 text-sm text-slate-500">Đang tải danh sách Lead...</Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="Chưa có yêu cầu tư vấn nào"
          description="Các đăng ký tư vấn từ form chân trang sẽ hiển thị tại đây."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Họ tên & Liên hệ</th>
                  <th className="px-4 py-3">Đơn vị</th>
                  <th className="px-4 py-3">Nhóm</th>
                  <th className="px-4 py-3">Nội dung</th>
                  <th className="px-4 py-3">Ngày gửi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{lead.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {lead.email}
                        {lead.phone ? ` • ${lead.phone}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {lead.organizationName || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="primary">
                        {ROLE_LABELS[lead.roleType] || lead.roleType}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-xs">
                      {lead.message || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(lead.createdAt).toLocaleString('vi-VN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
