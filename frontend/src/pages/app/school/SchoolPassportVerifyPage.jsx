import { useCallback, useEffect, useState } from 'react';
import { Award, Check, Loader2, XCircle } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import {
  fetchPendingPassportItems,
  verifyPassportItem,
} from '../../../features/passport/passportApi';

const TYPE_LABELS = {
  PROJECT: 'Dự án',
  CERTIFICATE: 'Chứng chỉ',
  ACTIVITY: 'Hoạt động',
};

export function SchoolPassportVerifyPage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  const loadPending = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetchPendingPassportItems();
      setItems(res.data.items);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách minh chứng chờ duyệt.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  async function handleVerify(item) {
    try {
      await verifyPassportItem(item.id, { decision: 'VERIFIED' });
      setToast({ message: `Đã xác thực "${item.title}".`, type: 'success' });
      await loadPending();
    } catch (err) {
      setToast({ message: err.message || 'Không thể xác thực.', type: 'error' });
    }
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    setReasonError('');
    if (rejectionReason.trim().length < 5) {
      setReasonError('Vui lòng nhập lý do từ chối (tối thiểu 5 ký tự).');
      return;
    }
    try {
      await verifyPassportItem(rejectTarget.id, {
        decision: 'REJECTED',
        rejectionReason: rejectionReason.trim(),
      });
      setToast({ message: 'Đã từ chối minh chứng.', type: 'success' });
      setRejectTarget(null);
      setRejectionReason('');
      await loadPending();
    } catch (err) {
      setReasonError(err.message || 'Không thể từ chối minh chứng.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-brand-text">
          Xác thực Skill Passport sinh viên
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kiểm tra và xác nhận các đồ án, chứng chỉ hoặc hoạt động do sinh viên
          trường mình gửi lên.
        </p>
      </div>

      {isLoading ? (
        <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm">Đang tải danh sách chờ xác thực...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="outline" size="sm" onClick={loadPending}>
            Thử lại
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Award}
          title="Không có minh chứng nào chờ xác thực"
          description="Khi sinh viên thêm minh chứng mới vào Skill Passport, yêu cầu sẽ hiển thị tại đây."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="warning">Chờ xác thực</Badge>
                  <Badge variant="neutral">
                    {TYPE_LABELS[item.type] || item.type}
                  </Badge>
                </div>
                <h2 className="font-display font-bold text-base text-brand-text">
                  {item.title}
                </h2>
                <p className="text-sm text-slate-600">
                  Sinh viên: <strong>{item.passport?.student?.fullName}</strong>{' '}
                  {item.passport?.student?.studentCode &&
                    `(${item.passport.student.studentCode})`}{' '}
                  • {item.passport?.student?.major || 'Chưa rõ ngành'}
                </p>
                {item.description && (
                  <p className="text-xs text-slate-500">{item.description}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" onClick={() => handleVerify(item)}>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Xác thực
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRejectTarget(item);
                    setRejectionReason('');
                    setReasonError('');
                  }}
                  className="text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  Từ chối
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Từ chối minh chứng: ${rejectTarget?.title || ''}`}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="passportRejectReason"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Lý do từ chối
            </label>
            <textarea
              id="passportRejectReason"
              rows={3}
              placeholder="VD: Thiếu đường dẫn minh chứng hoặc thông tin chưa khớp..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            />
            {reasonError && (
              <p className="mt-1 text-xs text-rose-600">{reasonError}</p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Hủy
            </Button>
            <Button type="submit" variant="danger">
              Xác nhận từ chối
            </Button>
          </div>
        </form>
      </Modal>

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
