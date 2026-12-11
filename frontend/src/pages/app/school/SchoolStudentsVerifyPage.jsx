import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Link2Off, UserCheck } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Toast } from '../../../components/ui/Toast';
import { useAuth } from '../../../features/auth/AuthContext';
import {
  fetchSchoolStudents,
  verifySchoolStudent,
} from '../../../features/stage4/stage4Api';

export function SchoolStudentsVerifyPage() {
  const { user } = useAuth();
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => setToast({ message, type });
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchSchoolStudents(filter);
      setItems(res.data?.items || []);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách sinh viên.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  async function handleVerify(student, decision) {
    try {
      setBusyId(student.id);
      await verifySchoolStudent(student.id, decision);
      showToast(
        decision === 'VERIFY'
          ? `Đã xác minh sinh viên ${student.fullName} thuộc trường.`
          : `Đã hủy liên kết sinh viên ${student.fullName}.`,
        'success'
      );
      await loadStudents();
    } catch (err) {
      showToast(err.message || 'Không thể cập nhật xác minh sinh viên.', 'error');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Xác minh sinh viên theo trường
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Xác nhận sinh viên tự khai báo tên trường khi đăng ký để gắn vào danh sách chính thức của Khoa/Trường.
          </p>
        </div>

        <div className="flex gap-2">
          {[
            { value: 'all', label: 'Tất cả' },
            { value: 'pending', label: 'Chờ xác minh' },
            { value: 'verified', label: 'Đã xác minh' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                filter === tab.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="p-6 text-sm text-slate-500">Đang tải danh sách sinh viên...</Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="Chưa có sinh viên nào"
          description="Khi sinh viên đăng ký tài khoản và nhập tên trường, hồ sơ sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="grid gap-4">
          {items.map((student) => {
            const isVerified = student.organizationId === user?.organizationId;
            return (
              <Card
                key={student.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-bold text-slate-900">
                      {student.fullName}
                    </h3>
                    {isVerified ? (
                      <Badge variant="success">Đã xác minh thuộc trường</Badge>
                    ) : (
                      <Badge variant="warning">Chờ xác minh</Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">
                    Email: {student.email} • Tên trường khai báo:{' '}
                    <span className="font-medium">
                      {student.schoolNameInput || student.organization?.name || '—'}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!isVerified ? (
                    <Button
                      size="sm"
                      disabled={busyId === student.id}
                      onClick={() => handleVerify(student, 'VERIFY')}
                    >
                      <CheckCircle2 className="w-4 h-4" /> Xác minh
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === student.id}
                      onClick={() => handleVerify(student, 'UNLINK')}
                    >
                      <Link2Off className="w-4 h-4" /> Hủy liên kết
                    </Button>
                  )}
                </div>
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
