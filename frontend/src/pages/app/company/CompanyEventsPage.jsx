import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { CalendarDays, Loader2, Plus } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { createEvent, fetchEvents } from '../../../features/events/eventsApi';
import { fetchTargetSchools } from '../../../features/recruitment/recruitmentApi';

const STATUS_BADGE = {
  DRAFT: { label: 'Chờ Khoa duyệt', variant: 'warning' },
  PUBLISHED: { label: 'Đã công bố', variant: 'accent' },
  COMPLETED: { label: 'Đã kết thúc', variant: 'neutral' },
  CANCELLED: { label: 'Đã hủy', variant: 'danger' },
  REJECTED: { label: 'Bị từ chối', variant: 'danger' },
};

const proposalSchema = z.object({
  title: z.string().trim().min(3, 'Tên sự kiện tối thiểu 3 ký tự.'),
  schoolId: z.string().min(1, 'Vui lòng chọn Nhà trường.'),
  location: z.string().trim().optional(),
  description: z.string().trim().optional(),
  startAt: z.string().min(1, 'Vui lòng chọn thời gian bắt đầu.'),
  endAt: z.string().min(1, 'Vui lòng chọn thời gian kết thúc.'),
});

export function CompanyEventsPage() {
  const [events, setEvents] = useState([]);
  const [schools, setSchools] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    schoolId: '',
    location: '',
    description: '',
    startAt: '',
    endAt: '',
  });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [evRes, schoolsRes] = await Promise.all([
        fetchEvents(),
        fetchTargetSchools(),
      ]);
      setEvents(evRes.data.items);
      const schoolList = schoolsRes.data.items;
      setSchools(schoolList);
      if (schoolList.length > 0) {
        setForm((prev) => ({
          ...prev,
          schoolId: prev.schoolId || schoolList[0].id,
        }));
      }
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách đề xuất sự kiện.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    const parsed = proposalSchema.safeParse(form);
    if (!parsed.success) {
      const next = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0]] = issue.message;
      }
      setErrors(next);
      return;
    }

    setIsSaving(true);
    try {
      await createEvent(parsed.data);
      setToast({
        message: 'Đã gửi đề xuất sự kiện tới Nhà trường.',
        type: 'success',
      });
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể gửi đề xuất.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand-text">
            Đề xuất sự kiện / Workshop
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Gửi đề xuất hội thảo hướng nghiệp hoặc ngày hội tuyển dụng tới Khoa
            để phối hợp tổ chức.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Đề xuất sự kiện
        </Button>
      </div>

      {isLoading ? (
        <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm">Đang tải dữ liệu...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="outline" size="sm" onClick={loadAll}>
            Thử lại
          </Button>
        </Card>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Chưa có đề xuất sự kiện nào"
          description="Gửi đề xuất workshop đầu tiên tới Nhà trường để kết nối trực tiếp với sinh viên."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              Đề xuất sự kiện
            </Button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          {events.map((ev) => {
            const st = STATUS_BADGE[ev.status] || STATUS_BADGE.DRAFT;
            return (
              <div key={ev.id} className="p-5 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={st.variant}>{st.label}</Badge>
                  <span className="text-xs text-slate-500">
                    Đơn vị tiếp nhận: {ev.organization?.name}
                  </span>
                </div>
                <h2 className="font-display font-bold text-base text-brand-text">
                  {ev.title}
                </h2>
                <p className="text-sm text-slate-600">
                  {new Date(ev.startAt).toLocaleString('vi-VN')} •{' '}
                  {ev.location || 'Thỏa thuận địa điểm với Khoa'}
                </p>
                {ev.status === 'REJECTED' && ev.rejectionReason && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5 inline-block">
                    Lý do từ chối: {ev.rejectionReason}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Đề xuất sự kiện / Workshop cùng Khoa"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Tên sự kiện / Workshop"
            name="proposalTitle"
            placeholder="Workshop Chia sẻ quy trình phỏng vấn IT"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            error={errors.title}
          />
          <div>
            <label
              htmlFor="proposalSchool"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Nhà trường phối hợp
            </label>
            <select
              id="proposalSchool"
              value={form.schoolId}
              onChange={(e) => setForm({ ...form, schoolId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            >
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {errors.schoolId && (
              <p className="mt-1 text-xs text-rose-600">{errors.schoolId}</p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Thời gian bắt đầu"
              name="proposalStart"
              type="datetime-local"
              value={form.startAt}
              onChange={(e) => setForm({ ...form, startAt: e.target.value })}
              error={errors.startAt}
            />
            <Input
              label="Thời gian kết thúc"
              name="proposalEnd"
              type="datetime-local"
              value={form.endAt}
              onChange={(e) => setForm({ ...form, endAt: e.target.value })}
              error={errors.endAt}
            />
          </div>
          <Input
            label="Địa điểm dự kiến"
            name="proposalLocation"
            placeholder="Hội trường hoặc trực tuyến"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Gửi đề xuất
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
