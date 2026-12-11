import { useCallback, useEffect, useState } from 'react';
import { Download, FileText, FolderOpen, Loader2 } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Toast } from '../../../components/ui/Toast';
import {
  downloadPartnershipDocument,
  fetchCompanyPartnerships,
} from '../../../features/partnerships/partnershipsApi';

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

export function CompanyPartnershipsPage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetchCompanyPartnerships();
      setItems(res.data.items);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách thỏa thuận hợp tác.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleDownload(partnershipId, doc) {
    try {
      await downloadPartnershipDocument(partnershipId, doc.id, doc.fileName);
    } catch (err) {
      setToast({
        message: err.message || 'Không thể tải xuống tài liệu.',
        type: 'error',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-brand-text">
          Hồ sơ hợp tác (MOU / MOA)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Danh sách thỏa thuận hợp tác liên kết với doanh nghiệp của bạn (chế độ
          chỉ xem).
        </p>
      </div>

      {isLoading ? (
        <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm">Đang tải hồ sơ hợp tác...</p>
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
          title="Chưa có thỏa thuận hợp tác nào"
          description="Khi Nhà trường liên kết doanh nghiệp của bạn vào hồ sơ MOU/MOA, thông tin và tài liệu đính kèm sẽ hiển thị tại đây."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          {items.map((item) => {
            const statusInfo =
              STATUS_LABELS[item.status] || STATUS_LABELS.ACTIVE;
            return (
              <div key={item.id} className="p-5 space-y-3">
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
                </div>

                <div>
                  <h2 className="font-display font-bold text-base text-brand-text">
                    {item.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Nhà trường: <strong>{item.school?.name}</strong> • Ký ngày:{' '}
                    {formatDate(item.signedAt)} • Hết hạn:{' '}
                    {formatDate(item.expiresAt)}
                  </p>
                  {item.scope && (
                    <p className="text-xs text-slate-500 mt-1">{item.scope}</p>
                  )}
                </div>

                {item.documents?.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                    {item.documents.map((doc) => (
                      <Button
                        key={doc.id}
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(item.id, doc)}
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{doc.title}</span>
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    ))}
                  </div>
                )}
              </div>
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
