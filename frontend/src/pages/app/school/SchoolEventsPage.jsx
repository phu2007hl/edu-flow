import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { z } from 'zod';
import {
  CalendarDays,
  Check,
  Copy,
  Loader2,
  Plus,
  QrCode,
  Trash2,
  Users,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../../features/auth/AuthContext';
import {
  createEvent,
  deleteEvent,
  fetchEventQrToken,
  fetchEventRegistrations,
  fetchEvents,
  manualCheckinStudent,
  updateEvent,
} from '../../../features/events/eventsApi';

const STATUS_BADGE = {
  DRAFT: { label: 'Đề xuất chờ duyệt', variant: 'warning' },
  PUBLISHED: { label: 'Đang mở đăng ký', variant: 'accent' },
  COMPLETED: { label: 'Đã kết thúc', variant: 'neutral' },
  CANCELLED: { label: 'Đã hủy', variant: 'danger' },
  REJECTED: { label: 'Đã từ chối', variant: 'danger' },
};

const eventSchema = z.object({
  title: z.string().trim().min(3, 'Tên sự kiện tối thiểu 3 ký tự.'),
  description: z.string().trim().optional(),
  location: z.string().trim().optional(),
  startAt: z.string().min(1, 'Vui lòng chọn thời gian bắt đầu.'),
  endAt: z.string().min(1, 'Vui lòng chọn thời gian kết thúc.'),
  capacity: z.string().optional(),
});

function formatDateTime(iso) {
  return new Date(iso).toLocaleString('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function SchoolEventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    startAt: '',
    endAt: '',
    capacity: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const [qrEvent, setQrEvent] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrToken, setQrToken] = useState('');
  const [qrSecondsLeft, setQrSecondsLeft] = useState(60);

  const [rejectEventTarget, setRejectEventTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const [regsEvent, setRegsEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loadingRegs, setLoadingRegs] = useState(false);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetchEvents();
      setEvents(res.data.items);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách sự kiện.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  async function handleCreate(e) {
    e.preventDefault();
    setFormErrors({});
    const parsed = eventSchema.safeParse(form);
    if (!parsed.success) {
      const next = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0]] = issue.message;
      }
      setFormErrors(next);
      return;
    }

    setIsSaving(true);
    try {
      await createEvent(parsed.data);
      setToast({ message: 'Đã tạo sự kiện mới.', type: 'success' });
      setFormOpen(false);
      setForm({
        title: '',
        description: '',
        location: '',
        startAt: '',
        endAt: '',
        capacity: '',
      });
      await loadEvents();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể tạo sự kiện.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePublish(ev) {
    try {
      await updateEvent(ev.id, { status: 'PUBLISHED' });
      setToast({ message: `Đã công bố sự kiện "${ev.title}".`, type: 'success' });
      await loadEvents();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể công bố sự kiện.',
        type: 'error',
      });
    }
  }

  async function handleDelete(ev) {
    try {
      await deleteEvent(ev.id);
      setToast({ message: 'Đã xóa sự kiện.', type: 'success' });
      await loadEvents();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể xóa sự kiện.',
        type: 'error',
      });
    }
  }

  const refreshQr = useCallback(async (evId) => {
    try {
      const res = await fetchEventQrToken(evId);
      const { token, expiresInSeconds } = res.data;
      setQrToken(token);
      setQrSecondsLeft(expiresInSeconds);
      const checkinUrl = `${window.location.origin}/app/student/events?checkin=${token}`;
      const url = await QRCode.toDataURL(checkinUrl, { width: 260, margin: 2 });
      setQrDataUrl(url);
    } catch (err) {
      setToast({
        message: err.message || 'Không thể tạo mã QR điểm danh.',
        type: 'error',
      });
    }
  }, []);

  useEffect(() => {
    if (!qrEvent) return undefined;
    const timer = setInterval(() => {
      setQrSecondsLeft((prev) => {
        if (prev <= 1) {
          refreshQr(qrEvent.id);
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [qrEvent, refreshQr]);

  async function openQrModal(ev) {
    setQrEvent(ev);
    await refreshQr(ev.id);
  }

  async function handleRejectProposal(e) {
    e.preventDefault();
    setRejectError('');
    if (rejectReason.trim().length < 5) {
      setRejectError('Vui lòng nhập lý do từ chối (tối thiểu 5 ký tự).');
      return;
    }
    try {
      await updateEvent(rejectEventTarget.id, {
        status: 'REJECTED',
        rejectionReason: rejectReason.trim(),
      });
      setToast({ message: 'Đã từ chối đề xuất sự kiện.', type: 'success' });
      setRejectEventTarget(null);
      setRejectReason('');
      await loadEvents();
    } catch (err) {
      setRejectError(err.message || 'Không thể từ chối đề xuất.');
    }
  }

  async function handleManualCheckin(studentUserId) {
    try {
      await manualCheckinStudent(regsEvent.id, studentUserId);
      setToast({
        message: 'Đã điểm danh thủ công và ghi nhận Skill Passport.',
        type: 'success',
      });
      const res = await fetchEventRegistrations(regsEvent.id);
      setRegistrations(res.data.items);
    } catch (err) {
      setToast({
        message: err.message || 'Không thể điểm danh thủ công.',
        type: 'error',
      });
    }
  }

  async function handleCopyToken(token) {
    try {
      await navigator.clipboard.writeText(token);
      setToast({ message: 'Đã sao chép mã điểm danh QR.', type: 'success' });
    } catch {
      setToast({ message: 'Không thể sao chép tự động.', type: 'error' });
    }
  }

  async function openRegistrations(ev) {
    setRegsEvent(ev);
    setLoadingRegs(true);
    try {
      const res = await fetchEventRegistrations(ev.id);
      setRegistrations(res.data.items);
    } catch (err) {
      setToast({
        message: err.message || 'Không thể tải danh sách đăng ký.',
        type: 'error',
      });
    } finally {
      setLoadingRegs(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand-text">
            Sự kiện & Điểm danh QR
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tạo hội thảo, duyệt đề xuất từ doanh nghiệp, xem danh sách đăng ký
            và xuất mã QR điểm danh.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Tạo sự kiện mới
        </Button>
      </div>

      {isLoading ? (
        <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm">Đang tải danh sách sự kiện...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="outline" size="sm" onClick={loadEvents}>
            Thử lại
          </Button>
        </Card>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Chưa có sự kiện nào"
          description="Tạo sự kiện hướng nghiệp đầu tiên hoặc chờ doanh nghiệp đối tác gửi đề xuất."
          action={
            <Button size="sm" onClick={() => setFormOpen(true)}>
              Tạo sự kiện mới
            </Button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          {events.map((ev) => {
            const st = STATUS_BADGE[ev.status] || STATUS_BADGE.PUBLISHED;
            const lockedDemo = user?.isDemo && ev.isDemo;
            return (
              <div
                key={ev.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={st.variant}>{st.label}</Badge>
                    {ev.createdBy?.role === 'COMPANY' && (
                      <Badge variant="primary">
                        Đề xuất từ {ev.createdBy.organization?.name || 'Doanh nghiệp'}
                      </Badge>
                    )}
                    {ev.isDemo && <Badge variant="neutral">Dữ liệu mẫu</Badge>}
                  </div>
                  <h2 className="font-display font-bold text-base text-brand-text">
                    {ev.title}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {formatDateTime(ev.startAt)} – {formatDateTime(ev.endAt)} •{' '}
                    {ev.location || 'Chưa ghi địa điểm'}
                    {ev.capacity ? ` • Tối đa ${ev.capacity} chỗ` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {ev.status === 'DRAFT' && (
                    <>
                      <Button
                        size="sm"
                        disabled={lockedDemo}
                        onClick={() => handlePublish(ev)}
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        Công bố
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={lockedDemo}
                        onClick={() => {
                          setRejectEventTarget(ev);
                          setRejectReason('');
                          setRejectError('');
                        }}
                        className="text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        Từ chối
                      </Button>
                    </>
                  )}
                  {ev.status === 'PUBLISHED' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openQrModal(ev)}
                    >
                      <QrCode className="w-4 h-4" aria-hidden="true" />
                      Mã QR điểm danh
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openRegistrations(ev)}
                  >
                    <Users className="w-4 h-4" aria-hidden="true" />
                    Đăng ký ({ev._count?.registrations || 0})
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={lockedDemo}
                    title={
                      lockedDemo
                        ? 'Tài khoản demo không thể xóa dữ liệu mẫu'
                        : 'Xóa sự kiện'
                    }
                    onClick={() => handleDelete(ev)}
                    className="text-rose-600 hover:bg-rose-50"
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

      {/* Modal tạo sự kiện */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title="Tạo sự kiện mới"
      >
        <form onSubmit={handleCreate} className="space-y-4" noValidate>
          <Input
            label="Tên sự kiện"
            name="eventTitle"
            placeholder="Hội thảo định hướng nghề nghiệp..."
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            error={formErrors.title}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Thời gian bắt đầu"
              name="eventStart"
              type="datetime-local"
              value={form.startAt}
              onChange={(e) => setForm({ ...form, startAt: e.target.value })}
              error={formErrors.startAt}
            />
            <Input
              label="Thời gian kết thúc"
              name="eventEnd"
              type="datetime-local"
              value={form.endAt}
              onChange={(e) => setForm({ ...form, endAt: e.target.value })}
              error={formErrors.endAt}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Địa điểm"
              name="eventLocation"
              placeholder="Hội trường A1"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
            <Input
              label="Số lượng tối đa (tùy chọn)"
              name="eventCapacity"
              type="number"
              min="1"
              placeholder="150"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            />
          </div>
          <div>
            <label
              htmlFor="eventDesc"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Mô tả nội dung
            </label>
            <textarea
              id="eventDesc"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Tạo & Công bố
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal QR Điểm danh */}
      <Modal
        isOpen={Boolean(qrEvent)}
        onClose={() => setQrEvent(null)}
        title={`Mã QR điểm danh: ${qrEvent?.title || ''}`}
        maxWidth="max-w-md"
      >
        <div className="flex flex-col items-center text-center space-y-4">
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="Mã QR điểm danh sự kiện"
              className="w-60 h-60 rounded-xl border border-slate-200 p-2 bg-white"
            />
          )}
          <div className="w-full rounded-xl bg-background border border-slate-200 p-3 flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-slate-700 truncate">
              {qrToken}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCopyToken(qrToken)}
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              Sao chép mã
            </Button>
          </div>
          <p className="text-xs font-semibold text-primary">
            Mã QR tự đổi sau {qrSecondsLeft} giây (hiệu lực 60 giây)
          </p>
          <p className="text-xs text-slate-500">
            Chỉ sinh viên đã đăng ký mới điểm danh được, trong khung giờ từ 15
            phút trước khi bắt đầu đến khi kết thúc.
          </p>
        </div>
      </Modal>

      {/* Modal danh sách đăng ký */}
      <Modal
        isOpen={Boolean(regsEvent)}
        onClose={() => setRegsEvent(null)}
        title={`Danh sách đăng ký: ${regsEvent?.title || ''}`}
      >
        {loadingRegs ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          </div>
        ) : registrations.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">
            Chưa có sinh viên nào đăng ký sự kiện này.
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {registrations.map((reg) => (
              <div
                key={reg.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-brand-text">
                    {reg.user.fullName}{' '}
                    {reg.user.studentCode && `(${reg.user.studentCode})`}
                  </p>
                  <p className="text-xs text-slate-500">
                    {reg.user.major || 'Chưa rõ ngành'} • {reg.user.email}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={reg.checkedInAt ? 'accent' : 'neutral'}>
                    {reg.checkedInAt ? 'Đã điểm danh' : 'Đã đăng ký'}
                  </Badge>
                  {!reg.checkedInAt && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleManualCheckin(reg.user.id)}
                    >
                      Điểm danh thủ công
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(rejectEventTarget)}
        onClose={() => setRejectEventTarget(null)}
        title={`Từ chối đề xuất: ${rejectEventTarget?.title || ''}`}
      >
        <form onSubmit={handleRejectProposal} className="space-y-4">
          <div>
            <label
              htmlFor="eventRejectReason"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Lý do từ chối
            </label>
            <textarea
              id="eventRejectReason"
              rows={3}
              placeholder="VD: Trùng lịch thi học kỳ hoặc cần điều chỉnh thời gian..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            />
            {rejectError && (
              <p className="mt-1 text-xs text-rose-600">{rejectError}</p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setRejectEventTarget(null)}
            >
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
