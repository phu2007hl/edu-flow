import { useEffect, useState } from 'react';
import { z } from 'zod';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

const partnershipSchema = z
  .object({
    title: z.string().trim().min(3, 'Tên thỏa thuận tối thiểu 3 ký tự.'),
    code: z.string().trim().min(2, 'Mã hồ sơ tối thiểu 2 ký tự.'),
    partnerMode: z.enum(['linked', 'manual']),
    companyId: z.string().optional(),
    companyName: z.string().trim().max(160).optional(),
    status: z.enum(['DRAFT', 'ACTIVE', 'EXPIRING_SOON', 'EXPIRED', 'TERMINATED']),
    signedAt: z.string().optional(),
    expiresAt: z.string().optional(),
    scope: z.string().trim().max(1500).optional(),
    contactName: z.string().trim().max(120).optional(),
    contactEmail: z
      .string()
      .trim()
      .email('Email đầu mối không hợp lệ.')
      .optional()
      .or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.partnerMode === 'linked' && !data.companyId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['companyId'],
        message: 'Vui lòng chọn doanh nghiệp đối tác.',
      });
    }
    if (
      data.partnerMode === 'manual' &&
      (!data.companyName || data.companyName.trim().length < 2)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['companyName'],
        message: 'Vui lòng nhập tên doanh nghiệp (tối thiểu 2 ký tự).',
      });
    }
  });

function toDateInputValue(iso) {
  if (!iso) return '';
  return new Date(iso).toISOString().slice(0, 10);
}

export function PartnershipFormModal({
  isOpen,
  onClose,
  companies,
  initialData,
  onSubmit,
}) {
  const isEditing = Boolean(initialData);
  const [form, setForm] = useState({
    title: '',
    code: '',
    partnerMode: 'linked',
    companyId: '',
    companyName: '',
    status: 'ACTIVE',
    signedAt: '',
    expiresAt: '',
    scope: '',
    contactName: '',
    contactEmail: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setServerError('');
    if (initialData) {
      const hasLinked = Boolean(initialData.companyId);
      setForm({
        title: initialData.title || '',
        code: initialData.code || '',
        partnerMode: hasLinked ? 'linked' : 'manual',
        companyId: initialData.companyId || companies[0]?.id || '',
        companyName: initialData.companyName || '',
        status: initialData.status || 'ACTIVE',
        signedAt: toDateInputValue(initialData.signedAt),
        expiresAt: toDateInputValue(initialData.expiresAt),
        scope: initialData.scope || '',
        contactName: initialData.contactName || '',
        contactEmail: initialData.contactEmail || '',
      });
    } else {
      setForm({
        title: '',
        code: '',
        partnerMode: companies.length > 0 ? 'linked' : 'manual',
        companyId: companies[0]?.id || '',
        companyName: '',
        status: 'ACTIVE',
        signedAt: '',
        expiresAt: '',
        scope: '',
        contactName: '',
        contactEmail: '',
      });
    }
  }, [isOpen, initialData, companies]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setServerError('');

    const parsed = partnershipSchema.safeParse(form);
    if (!parsed.success) {
      const next = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0]] = issue.message;
      }
      setErrors(next);
      return;
    }

    setIsSubmitting(true);
    try {
      const { partnerMode, ...rest } = parsed.data;
      const payload = {
        ...rest,
        companyId: partnerMode === 'linked' ? rest.companyId : null,
        companyName: partnerMode === 'manual' ? rest.companyName : null,
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setServerError(err.message || 'Không thể lưu hồ sơ hợp tác.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Cập nhật hồ sơ hợp tác' : 'Thêm hồ sơ hợp tác mới'}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {serverError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Mã hồ sơ"
            name="code"
            placeholder="MOU-2026-002"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            error={errors.code}
          />
          <div className="sm:col-span-2">
            <Input
              label="Tên thỏa thuận hợp tác"
              name="title"
              placeholder="Thỏa thuận tiếp nhận thực tập sinh..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              error={errors.title}
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-medium text-brand-text">
            Doanh nghiệp đối tác
          </span>
          <div className="flex flex-wrap gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="partnerMode"
                checked={form.partnerMode === 'linked'}
                onChange={() => setForm({ ...form, partnerMode: 'linked' })}
                className="text-primary focus:ring-primary"
              />
              <span>Chọn doanh nghiệp đã có tài khoản</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="partnerMode"
                checked={form.partnerMode === 'manual'}
                onChange={() => setForm({ ...form, partnerMode: 'manual' })}
                className="text-primary focus:ring-primary"
              />
              <span>Nhập tên doanh nghiệp chưa có tài khoản</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {form.partnerMode === 'linked' ? (
            <div>
              <label
                htmlFor="partnershipCompany"
                className="block text-sm font-medium text-brand-text mb-1.5"
              >
                Tài khoản Doanh nghiệp
              </label>
              <select
                id="partnershipCompany"
                value={form.companyId}
                onChange={(e) =>
                  setForm({ ...form, companyId: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {companies.length === 0 && (
                  <option value="">Chưa có doanh nghiệp được duyệt</option>
                )}
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.companyId && (
                <p className="mt-1 text-xs text-rose-600">{errors.companyId}</p>
              )}
            </div>
          ) : (
            <Input
              label="Tên doanh nghiệp"
              name="companyName"
              placeholder="Công ty TNHH..."
              value={form.companyName}
              onChange={(e) =>
                setForm({ ...form, companyName: e.target.value })
              }
              error={errors.companyName}
            />
          )}

          <div>
            <label
              htmlFor="partnershipStatus"
              className="block text-sm font-medium text-brand-text mb-1.5"
            >
              Trạng thái
            </label>
            <select
              id="partnershipStatus"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="ACTIVE">Đang hiệu lực</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="EXPIRING_SOON">Sắp hết hạn</option>
              <option value="EXPIRED">Đã hết hạn</option>
              <option value="TERMINATED">Đã chấm dứt</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Ngày ký"
            name="signedAt"
            type="date"
            value={form.signedAt}
            onChange={(e) => setForm({ ...form, signedAt: e.target.value })}
          />
          <Input
            label="Ngày hết hạn"
            name="expiresAt"
            type="date"
            value={form.expiresAt}
            onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Đầu mối doanh nghiệp"
            name="contactName"
            placeholder="Trần Thu Hà"
            value={form.contactName}
            onChange={(e) => setForm({ ...form, contactName: e.target.value })}
          />
          <Input
            label="Email đầu mối"
            name="contactEmail"
            type="email"
            placeholder="hr@company.vn"
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            error={errors.contactEmail}
          />
        </div>

        <div>
          <label
            htmlFor="partnershipScope"
            className="block text-sm font-medium text-brand-text mb-1.5"
          >
            Phạm vi hợp tác
          </label>
          <textarea
            id="partnershipScope"
            rows={3}
            placeholder="Số lượng sinh viên thực tập, phối hợp workshop..."
            value={form.scope}
            onChange={(e) => setForm({ ...form, scope: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-brand-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Lưu thay đổi' : 'Tạo hồ sơ'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
