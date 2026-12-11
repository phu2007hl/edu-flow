import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { z } from 'zod';
import {
  Award,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import {
  addPassportItem,
  deletePassportItem,
  fetchMyPassport,
  updateMyPassport,
  updatePassportItem,
} from '../../../features/passport/passportApi';

const TYPE_LABELS = {
  PROJECT: 'Dự án',
  CERTIFICATE: 'Chứng chỉ',
  ACTIVITY: 'Hoạt động',
  INTERNSHIP_EVALUATION: 'Đánh giá thực tập',
};

const VERIFY_BADGE = {
  PENDING: { label: 'Chưa xác thực', variant: 'warning', icon: Clock },
  VERIFIED: { label: 'Đã xác thực', variant: 'accent', icon: CheckCircle2 },
  REJECTED: { label: 'Từ chối', variant: 'danger', icon: XCircle },
};

const itemSchema = z.object({
  type: z.enum(['PROJECT', 'CERTIFICATE', 'ACTIVITY']),
  title: z.string().trim().min(3, 'Tiêu đề tối thiểu 3 ký tự.'),
  issuer: z.string().trim().optional(),
  description: z.string().trim().optional(),
  evidenceUrl: z
    .string()
    .trim()
    .url('Liên kết minh chứng không hợp lệ.')
    .optional()
    .or(z.literal('')),
});

export function StudentPassportPage() {
  const [passport, setPassport] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [headline, setHeadline] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    type: 'PROJECT',
    title: '',
    issuer: '',
    description: '',
    evidenceUrl: '',
  });
  const [itemErrors, setItemErrors] = useState({});
  const [isAdding, setIsAdding] = useState(false);

  const loadPassport = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetchMyPassport();
      const p = res.data.passport;
      setPassport(p);
      setHeadline(p.headline || '');
      setSkillsText((p.skills || []).join(', '));
      const publicUrl = `${window.location.origin}/passport/${p.publicCode}`;
      const qr = await QRCode.toDataURL(publicUrl, { width: 180, margin: 1 });
      setQrDataUrl(qr);
    } catch (err) {
      setError(err.message || 'Không thể tải Skill Passport.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPassport();
  }, [loadPassport]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await updateMyPassport({ headline, skills });
      setToast({ message: 'Đã cập nhật thông tin Skill Passport.', type: 'success' });
      await loadPassport();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể cập nhật hồ sơ.',
        type: 'error',
      });
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleTogglePublic() {
    try {
      await updateMyPassport({ isPublic: !passport.isPublic });
      setToast({
        message: !passport.isPublic
          ? 'Đã bật chế độ công khai cho Skill Passport.'
          : 'Đã chuyển Skill Passport sang chế độ riêng tư.',
        type: 'success',
      });
      await loadPassport();
    } catch (err) {
      setToast({ message: err.message || 'Thao tác thất bại.', type: 'error' });
    }
  }

  async function handleAddItem(e) {
    e.preventDefault();
    setItemErrors({});
    const parsed = itemSchema.safeParse(itemForm);
    if (!parsed.success) {
      const next = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0]] = issue.message;
      }
      setItemErrors(next);
      return;
    }

    setIsAdding(true);
    try {
      if (editingItem) {
        await updatePassportItem(editingItem.id, parsed.data);
        setToast({
          message:
            'Đã cập nhật minh chứng (chuyển về trạng thái chờ Khoa xác thực).',
          type: 'success',
        });
      } else {
        await addPassportItem(parsed.data);
        setToast({
          message: 'Đã thêm minh chứng mới (chờ Khoa xác thực).',
          type: 'success',
        });
      }
      setAddOpen(false);
      setEditingItem(null);
      setItemForm({
        type: 'PROJECT',
        title: '',
        issuer: '',
        description: '',
        evidenceUrl: '',
      });
      await loadPassport();
    } catch (err) {
      setToast({
        message: err.message || 'Không thể lưu minh chứng.',
        type: 'error',
      });
    } finally {
      setIsAdding(false);
    }
  }

  async function handleToggleItemVisibility(item) {
    try {
      await updatePassportItem(item.id, {
        isVisibleOnPublic: !item.isVisibleOnPublic,
      });
      await loadPassport();
    } catch (err) {
      setToast({ message: err.message || 'Không thể cập nhật.', type: 'error' });
    }
  }

  async function handleDeleteItem(itemId) {
    try {
      await deletePassportItem(itemId);
      setToast({ message: 'Đã xóa minh chứng.', type: 'success' });
      await loadPassport();
    } catch (err) {
      setToast({ message: err.message || 'Không thể xóa minh chứng.', type: 'error' });
    }
  }

  async function handleCopyLink() {
    const publicUrl = `${window.location.origin}/passport/${passport.publicCode}`;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setToast({ message: 'Đã sao chép liên kết công khai.', type: 'success' });
    } catch {
      setToast({ message: 'Không thể sao chép liên kết.', type: 'error' });
    }
  }

  if (isLoading) {
    return (
      <Card className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm">Đang tải Skill Passport...</p>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6 text-center space-y-3">
        <p className="text-sm text-rose-600">{error}</p>
        <Button variant="outline" size="sm" onClick={loadPassport}>
          Thử lại
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand-text">
            Skill Passport của tôi
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Quản lý dự án, chứng chỉ, hoạt động và chia sẻ hồ sơ năng lực qua
            mã QR.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingItem(null);
            setItemForm({
              type: 'PROJECT',
              title: '',
              issuer: '',
              description: '',
              evidenceUrl: '',
            });
            setItemErrors({});
            setAddOpen(true);
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Thêm minh chứng
        </Button>
      </div>

      {/* Chia sẻ & QR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-8 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-base text-brand-text">
                Thông tin hiển thị công khai
              </h2>
              <p className="text-xs text-slate-500">
                Mã hồ sơ: <span className="font-mono">{passport.publicCode}</span>
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleTogglePublic}>
              {passport.isPublic ? (
                <>
                  <Eye className="w-4 h-4 text-accent-700" aria-hidden="true" />
                  Đang công khai
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  Đang riêng tư
                </>
              )}
            </Button>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <Input
              label="Tiêu đề ngắn"
              name="headline"
              placeholder="Sinh viên năm 3 ngành Kỹ thuật Phần mềm..."
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
            />
            <Input
              label="Kỹ năng (phân cách bằng dấu phẩy)"
              name="skills"
              placeholder="React, Node.js, SQL, Làm việc nhóm"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
            />
            <Button type="submit" size="sm" isLoading={isSavingProfile}>
              Lưu thông tin
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-4 p-6 flex flex-col items-center text-center space-y-3">
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="Mã QR Skill Passport"
              className="w-40 h-40 rounded-xl border border-slate-200 p-1.5 bg-white"
            />
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyLink}>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              Sao chép link
            </Button>
            <Link to={`/passport/${passport.publicCode}`} target="_blank">
              <Button size="sm">
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                Xem trang công khai
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* Danh sách minh chứng */}
      {passport.items?.length === 0 ? (
        <EmptyState
          icon={Award}
          title="Chưa có minh chứng nào"
          description="Thêm đồ án, chứng chỉ hoặc điểm danh sự kiện để tích lũy minh chứng trên Skill Passport."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          {passport.items.map((item) => {
            const st = VERIFY_BADGE[item.verificationStatus] || VERIFY_BADGE.PENDING;
            const StatusIcon = st.icon;
            const isEval = item.type === 'INTERNSHIP_EVALUATION';

            return (
              <div
                key={item.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">
                      {TYPE_LABELS[item.type] || item.type}
                    </Badge>
                    <Badge variant={st.variant}>
                      <StatusIcon className="w-3 h-3" aria-hidden="true" />
                      {st.label}
                    </Badge>
                    {!item.isVisibleOnPublic && (
                      <Badge variant="neutral">Đang ẩn trên trang công khai</Badge>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-base text-brand-text">
                    {item.title}
                  </h3>
                  {item.issuer && (
                    <p className="text-xs text-slate-600">
                      Đơn vị cấp / xác nhận: <strong>{item.issuer}</strong>
                    </p>
                  )}
                  {item.description && (
                    <p className="text-sm text-slate-600">{item.description}</p>
                  )}
                  {item.verificationStatus === 'REJECTED' &&
                    item.rejectionReason && (
                      <p className="text-xs text-rose-700">
                        Lý do từ chối: {item.rejectionReason}
                      </p>
                    )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleItemVisibility(item)}
                  >
                    {item.isVisibleOnPublic ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        Ẩn công khai
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        Hiện công khai
                      </>
                    )}
                  </Button>
                  {!isEval && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItem(item);
                          setItemForm({
                            type: item.type,
                            title: item.title || '',
                            issuer: item.issuer || '',
                            description: item.description || '',
                            evidenceUrl: item.evidenceUrl || '',
                          });
                          setItemErrors({});
                          setAddOpen(true);
                        }}
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-primary"
                        aria-label={`Sửa ${item.title}`}
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Xóa ${item.title}`}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={addOpen}
        onClose={() => {
          setAddOpen(false);
          setEditingItem(null);
        }}
        title={
          editingItem
            ? 'Cập nhật minh chứng'
            : 'Thêm minh chứng vào Skill Passport'
        }
      >
        <form onSubmit={handleAddItem} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="itemType"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Loại minh chứng
            </label>
            <select
              id="itemType"
              value={itemForm.type}
              onChange={(e) =>
                setItemForm({ ...itemForm, type: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            >
              <option value="PROJECT">Dự án / Đồ án</option>
              <option value="CERTIFICATE">Chứng chỉ</option>
              <option value="ACTIVITY">Hoạt động ngoại khóa</option>
            </select>
          </div>
          <Input
            label="Tiêu đề"
            name="itemTitle"
            placeholder="VD: Đồ án Hệ thống quản lý thư viện"
            value={itemForm.title}
            onChange={(e) =>
              setItemForm({ ...itemForm, title: e.target.value })
            }
            error={itemErrors.title}
          />
          <Input
            label="Đơn vị tổ chức / Cấp chứng chỉ"
            name="itemIssuer"
            placeholder="Khoa CNTT / Câu lạc bộ..."
            value={itemForm.issuer}
            onChange={(e) =>
              setItemForm({ ...itemForm, issuer: e.target.value })
            }
          />
          <Input
            label="Liên kết minh chứng (GitHub, Drive, chứng chỉ...)"
            name="itemUrl"
            placeholder="https://..."
            value={itemForm.evidenceUrl}
            onChange={(e) =>
              setItemForm({ ...itemForm, evidenceUrl: e.target.value })
            }
            error={itemErrors.evidenceUrl}
          />
          <div>
            <label
              htmlFor="itemDesc"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Mô tả chi tiết
            </label>
            <textarea
              id="itemDesc"
              rows={3}
              value={itemForm.description}
              onChange={(e) =>
                setItemForm({ ...itemForm, description: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none"
            />
          </div>
          <p className="text-xs text-slate-500">
            Minh chứng tự thêm sẽ ở trạng thái <strong>Chưa xác thực</strong> cho
            đến khi Khoa kiểm tra và xác nhận.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" isLoading={isAdding}>
              Gửi yêu cầu xác thực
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
