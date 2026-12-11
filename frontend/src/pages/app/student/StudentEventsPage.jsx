import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Loader2,
  QrCode,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Toast } from '../../../components/ui/Toast';
import {
  cancelEventRegistration,
  checkinEventWithToken,
  fetchEvents,
  registerEvent,
} from '../../../features/events/eventsApi';

export function StudentEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [checkinToken, setCheckinToken] = useState(
    () => searchParams.get('checkin') || ''
  );
  const [isCheckingIn, setIsCheckingIn] = useState(false);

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

  async function handleCheckin(e) {
    e.preventDefault();
    if (!checkinToken.trim()) {
      setToast({ message: 'Vui lòng nhập mã QR điểm danh.', type: 'error' });
      return;
    }

    setIsCheckingIn(true);
    try {
      const res = await checkinEventWithToken(checkinToken.trim());
      setToast({ message: res.message, type: 'success' });
      setCheckinToken('');
      if (searchParams.get('checkin')) {
        setSearchParams({});
      }
      await loadEvents();
    } catch (err) {
      setToast({
        message: err.message || 'Điểm danh thất bại.',
        type: 'error',
      });
    } finally {
      setIsCheckingIn(false);
    }
  }

  async function handleRegister(evId) {
    try {
      await registerEvent(evId);
      setToast({ message: 'Đã đăng ký tham gia sự kiện.', type: 'success' });
      await loadEvents();
    } catch (err) {
      setToast({ message: err.message || 'Không thể đăng ký.', type: 'error' });
    }
  }

  async function handleCancel(evId) {
    try {
      await cancelEventRegistration(evId);
      setToast({ message: 'Đã hủy đăng ký sự kiện.', type: 'success' });
      await loadEvents();
    } catch (err) {
      setToast({ message: err.message || 'Không thể hủy đăng ký.', type: 'error' });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-brand-text">
          Sự kiện & Workshop
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Đăng ký tham gia hội thảo do Nhà trường tổ chức và điểm danh bằng mã
          QR tại sự kiện.
        </p>
      </div>

      {/* Khối nhập mã điểm danh QR */}
      <Card className="p-5">
        <form
          onSubmit={handleCheckin}
          className="flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1">
            <Input
              label="Điểm danh sự kiện bằng mã QR"
              name="qrToken"
              placeholder="Dán mã điểm danh QR từ ban tổ chức..."
              value={checkinToken}
              onChange={(e) => setCheckinToken(e.target.value)}
            />
          </div>
          <Button type="submit" isLoading={isCheckingIn}>
            <QrCode className="w-4 h-4" aria-hidden="true" />
            Xác nhận điểm danh
          </Button>
        </form>
      </Card>

      {isLoading ? (
        <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm">Đang tải sự kiện...</p>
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
          title="Chưa có sự kiện nào đang mở"
          description="Các hội thảo và ngày hội việc làm của trường bạn sẽ hiển thị tại đây."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          {events.map((ev) => {
            const reg = ev.myRegistration;
            return (
              <div
                key={ev.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent">Đang mở đăng ký</Badge>
                    {ev.isDemo && <Badge variant="neutral">Dữ liệu mẫu</Badge>}
                  </div>
                  <h2 className="font-display font-bold text-base text-brand-text">
                    {ev.title}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {new Date(ev.startAt).toLocaleString('vi-VN')} •{' '}
                    {ev.location || 'Chưa ghi địa điểm'}
                    {ev.capacity
                      ? ` • Đã đăng ký ${ev._count?.registrations || 0}/${ev.capacity}`
                      : ''}
                  </p>
                  {ev.description && (
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {ev.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {reg?.checkedInAt ? (
                    <Badge variant="accent">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Đã điểm danh
                    </Badge>
                  ) : reg ? (
                    <>
                      <Badge variant="primary">Đã đăng ký</Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancel(ev.id)}
                      >
                        Hủy đăng ký
                      </Button>
                    </>
                  ) : ev.capacity &&
                    (ev._count?.registrations || 0) >= ev.capacity ? (
                    <Badge variant="neutral">Đã đủ chỗ</Badge>
                  ) : (
                    <Button size="sm" onClick={() => handleRegister(ev.id)}>
                      Đăng ký tham gia
                    </Button>
                  )}
                </div>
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
