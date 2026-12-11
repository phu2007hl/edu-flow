import { z } from 'zod';

const PARTNERSHIP_STATUSES = [
  'DRAFT',
  'ACTIVE',
  'EXPIRING_SOON',
  'EXPIRED',
  'TERMINATED',
];

const basePartnershipSchema = z.object({
  title: z
    .string({ required_error: 'Vui lòng nhập tên thỏa thuận hợp tác.' })
    .trim()
    .min(3, 'Tên thỏa thuận phải có ít nhất 3 ký tự.')
    .max(200),
  code: z
    .string({ required_error: 'Vui lòng nhập mã hồ sơ.' })
    .trim()
    .min(2, 'Mã hồ sơ phải có ít nhất 2 ký tự.')
    .max(60),
  companyId: z.string().trim().optional().nullable().or(z.literal('')),
  companyName: z.string().trim().max(160).optional().nullable().or(z.literal('')),
  status: z.enum(PARTNERSHIP_STATUSES).optional().default('ACTIVE'),
  signedAt: z.string().optional().nullable().or(z.literal('')),
  expiresAt: z.string().optional().nullable().or(z.literal('')),
  scope: z.string().trim().max(1500).optional().or(z.literal('')),
  contactName: z.string().trim().max(120).optional().or(z.literal('')),
  contactEmail: z
    .string()
    .trim()
    .email('Email đầu mối không hợp lệ.')
    .optional()
    .or(z.literal('')),
  notes: z.string().trim().max(1500).optional().or(z.literal('')),
});

export const createPartnershipSchema = basePartnershipSchema.superRefine(
  (data, ctx) => {
    const hasCompanyId = Boolean(data.companyId && data.companyId.trim());
    const hasCompanyName = Boolean(
      data.companyName && data.companyName.trim().length >= 2
    );
    if (!hasCompanyId && !hasCompanyName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['companyId'],
        message:
          'Vui lòng chọn doanh nghiệp đối tác hoặc nhập tên doanh nghiệp.',
      });
    }
  }
);

export const updatePartnershipSchema = basePartnershipSchema.partial();
