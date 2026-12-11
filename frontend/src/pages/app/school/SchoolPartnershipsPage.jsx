import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  FolderOpen,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../../features/auth/AuthContext';
import {
  createPartnership,
  deletePartnership,
  fetchPartnerCompanies,
  fetchPartnerships,
  updatePartnership,
} from '../../../features/partnerships/partnershipsApi';
import { PartnershipFormModal } from '../../../features/partnerships/PartnershipFormModal';
import { PartnershipDocumentsModal } from '../../../features/partnerships/PartnershipDocumentsModal';

const STATUS_LABELS = {
  ACTIVE: { label: 'Đang hiệu lực', variant: 'accent' },
  DRAFT: { label: 'Bản nháp', variant: 'neutral' },
  EXPIRING_SOON: { label: 'Sắp hết hạn', variant: 'warning' },
  EXPIRED: { label: 'Đã hết hạn', variant: 'danger' },
  TERMINATED: { label: 'Đã chấm dứt', variant: 'neutral' },
};

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('vi-VN');
}

export function SchoolPartnershipsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    expiringSoonCount: 0,
    expired: 0,
  });
  const [companies, setCompanies] = useState([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expiringOnly, setExpiringOnly] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [docsTargetId, setDocsTargetId] = useState(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [listRes, companiesRes] = await Promise.all([
        fetchPartnerships({ q, status: statusFilter, expiringSoon: expiringOnly }),
        fetchPartnerCompanies(),
      ]);
      setItems(listRes.data.items);
      setSummary(listRes.data.summary);
      setCompanies(companiesRes.data.items);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách hồ sơ hợp tác.');
    } finally {
      setIsLoading(false);
    }
  }, [q, statusFilter, expiringOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSave(payload) {
    if (editingItem) {
      await updatePartnership(editingItem.id, payload);
      setToast({ message: 'Đã cập nhật hồ sơ hợp tác.', type: 'success' });
    } else {
      await createPartnership(payload);
      setToast({ message: 'Đã thêm hồ sơ hợp tác mới.', type: 'success' });
    }
    await loadData();
  }

  async function handleDelete(item) {
    try {
      await deletePartnership(item.id);
      setToast({ message: 'Đã xóa hồ sơ hợp tác.', type: 'success' });
      await loadData();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể xóa hồ sơ hợp tác.',
        type: 'error',
      });
    }
  }

  const docsPartnership = items.find((p) => p.id === docsTargetId) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand-text">
            Hồ sơ hợp tác (MOU / MOA)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Theo dõi thỏa thuận với doanh nghiệp đối tác, tài liệu đính kèm và
            hạn gia hạn.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingItem(null);
            setFormModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Thêm hồ sơ MOU/MOA
        </Button>
      </div>

      {/* Cảnh báo sắp hết hạn trong 30 ngày */}
      {summary.expiringSoonCount > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <AlertTriangle
              className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Có <strong>{summary.expiringSoonCount}</strong> hồ sơ hợp tác sắp
              hết hạn trong vòng 30 ngày tới.
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpiringOnly((prev) => !prev)}
          >
            {expiringOnly ? 'Hiện tất cả hồ sơ' : 'Lọc hồ sơ sắp hết hạn'}
          </Button>
        </div>
      )}

      {/* Thanh tìm kiếm & lọc */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Tìm theo mã hồ sơ, tên thỏa thuận hoặc doanh nghiệp..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-brand-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Lọc theo trạng thái"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-brand-text focus:border-primary focus:outline-none"
            >
              <option value="">Tất cả trạng thái ({summary.total})</option>
              <option value="ACTIVE">Đang hiệu lực ({summary.active})</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="EXPIRING_SOON">Sắp hết hạn</option>
              <option value="EXPIRED">Đã hết hạn ({summary.expired})</option>
              <option value="TERMINATED">Đã chấm dứt</option>
            </select>
          </div>
          <div className="md:col-span-3 flex items-center">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={expiringOnly}
                onChange={(e) => setExpiringOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
              />
              <span>Sắp hết hạn (≤ 30 ngày)</span>
            </label>
          </div>
        </div>
      </Card>

      {/* Danh sách hồ sơ */}
      {isLoading ? (
        <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm">Đang tải danh sách hồ sơ hợp tác...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="outline" size="sm" onClick={loadData}>
            Thử lại
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="Chưa có hồ sơ hợp tác phù hợp"
          description="Thử thay đổi bộ lọc tìm kiếm hoặc thêm thỏa thuận MOU/MOA mới với doanh nghiệp đối tác."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditingItem(null);
                setFormModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Thêm hồ sơ mới
            </Button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          {items.map((item) => {
            const statusInfo =
              STATUS_LABELS[item.status] || STATUS_LABELS.ACTIVE;
            const deleteBlockedForDemo = user?.isDemo && item.isDemo;

            return (
              <div
                key={item.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-secondary bg-light-blue px-2 py-0.5 rounded">
                      {item.code}
                    </span>
                    <Badge variant={statusInfo.variant}>
                      {statusInfo.label}
                    </Badge>
                    {item.isExpiringSoon && (
                      <Badge variant="warning">
                        Còn {item.daysRemaining} ngày
                      </Badge>
                    )}
                    {item.isDemo && <Badge variant="neutral">Dữ liệu mẫu</Badge>}
                  </div>

                  <h2 className="font-display font-bold text-base text-brand-text">
                    {item.title}
                  </h2>

                  <p className="text-sm text-slate-600">
                    Đối tác:{' '}
                    <strong>
                      {item.partnerDisplayName || item.company?.name || item.companyName}
                    </strong>{' '}
                    • Ký ngày: {formatDate(item.signedAt)} • Hết hạn:{' '}
                    {formatDate(item.expiresAt)}
                  </p>
                  {item.scope && (
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {item.scope}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDocsTargetId(item.id)}
                  >
                    <FileText className="w-4 h-4" aria-hidden="true" />
                    Tài liệu ({item.documents?.length || 0})
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={deleteBlockedForDemo}
                    title={
                      deleteBlockedForDemo
                        ? 'Tài khoản demo không thể sửa dữ liệu mẫu'
                        : 'Sửa hồ sơ hợp tác'
                    }
                    onClick={() => {
                      setEditingItem(item);
                      setFormModalOpen(true);
                    }}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                    Sửa
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={deleteBlockedForDemo}
                    title={
                      deleteBlockedForDemo
                        ? 'Tài khoản demo không thể xóa dữ liệu mẫu'
                        : 'Xóa hồ sơ hợp tác'
                    }
                    onClick={() => handleDelete(item)}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    Xóa
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PartnershipFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        companies={companies}
        initialData={editingItem}
        onSubmit={handleSave}
      />

      <PartnershipDocumentsModal
        partnership={docsPartnership}
        onClose={() => setDocsTargetId(null)}
        onChanged={loadData}
        canDeleteSeeded={!user?.isDemo}
      />

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
