import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Check, Loader2, XCircle } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../../features/auth/AuthContext';
import {
  fetchJobs,
  reviewJob,
} from '../../../features/recruitment/recruitmentApi';

const STATUS_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'REJECTED', label: 'Từ chối' },
];

const STATUS_BADGE = {
  PENDING: { label: 'Chờ duyệt', variant: 'warning' },
  APPROVED: { label: 'Đã duyệt', variant: 'accent' },
  REJECTED: { label: 'Từ chối', variant: 'danger' },
  CLOSED: { label: 'Đã đóng', variant: 'neutral' },
};

export function SchoolJobsModerationPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [isReviewing, setIsReviewing] = useState(false);

  const loadJobs = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetchJobs({ status: statusFilter });
      setJobs(res.data.items);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách tin tuyển dụng.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  async function handleApprove(job) {
    try {
      await reviewJob(job.id, { decision: 'APPROVED' });
      setToast({ message: `Đã duyệt tin "${job.title}".`, type: 'success' });
      await loadJobs();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể duyệt tin tuyển dụng.',
        type: 'error',
      });
    }
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    setReasonError('');
    if (rejectionReason.trim().length < 5) {
      setReasonError('Vui lòng nhập lý do từ chối (tối thiểu 5 ký tự).');
      return;
    }

    setIsReviewing(true);
    try {
      await reviewJob(rejectTarget.id, {
        decision: 'REJECTED',
        rejectionReason: rejectionReason.trim(),
      });
      setToast({ message: 'Đã từ chối tin tuyển dụng.', type: 'success' });
      setRejectTarget(null);
      setRejectionReason('');
      await loadJobs();
    } catch (err) {
      setReasonError(err.message || 'Không thể từ chối tin.');
    } finally {
      setIsReviewing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand-text">
            Kiểm duyệt tin tuyển dụng
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Xem xét tin thực tập từ doanh nghiệp trước khi hiển thị cho sinh
            viên ứng tuyển.
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-slate-600 hover:text-brand-text'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm">Đang tải danh sách tin tuyển dụng...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="outline" size="sm" onClick={loadJobs}>
            Thử lại
          </Button>
        </Card>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Không có tin tuyển dụng nào"
          description="Hiện chưa có tin tuyển dụng phù hợp với bộ lọc trạng thái này."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          {jobs.map((job) => {
            const badge = STATUS_BADGE[job.status] || STATUS_BADGE.PENDING;
            const lockedDemo = user?.isDemo && job.isDemo;

            return (
              <div
                key={job.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    <Badge variant="neutral">{job.jobType}</Badge>
                    {job.isDemo && <Badge variant="neutral">Dữ liệu mẫu</Badge>}
                  </div>
                  <h2 className="font-display font-bold text-base text-brand-text">
                    {job.title}
                  </h2>
                  <p className="text-sm text-slate-600">
                    Doanh nghiệp: <strong>{job.company?.name}</strong> •{' '}
                    {job.location || 'Chưa ghi địa điểm'}
                  </p>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {job.description}
                  </p>
                  {job.status === 'REJECTED' && job.rejectionReason && (
                    <p className="text-xs text-rose-700">
                      Lý do từ chối: {job.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {job.status !== 'APPROVED' && (
                    <Button
                      size="sm"
                      disabled={lockedDemo}
                      onClick={() => handleApprove(job)}
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Duyệt tin
                    </Button>
                  )}
                  {job.status !== 'REJECTED' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={lockedDemo}
                      title={
                        lockedDemo
                          ? 'Tài khoản demo không thể thay đổi trạng thái dữ liệu mẫu'
                          : 'Từ chối tin'
                      }
                      onClick={() => {
                        setRejectTarget(job);
                        setRejectionReason('');
                        setReasonError('');
                      }}
                      className="text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      Từ chối
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Từ chối tin: ${rejectTarget?.title || ''}`}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="rejectionReason"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Lý do từ chối (gửi tới Doanh nghiệp)
            </label>
            <textarea
              id="rejectionReason"
              rows={3}
              placeholder="VD: Cần bổ sung rõ thời lượng thực tập và quyền lợi hỗ trợ..."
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
            <Button type="submit" variant="danger" isLoading={isReviewing}>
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
