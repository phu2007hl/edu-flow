import { z } from 'zod';

export const updatePassportSchema = z.object({
  isPublic: z.boolean().optional(),
  headline: z.string().trim().max(180).optional().nullable().or(z.literal('')),
  bio: z.string().trim().max(1000).optional().nullable().or(z.literal('')),
  skills: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
  careerTrack: z.string().trim().max(160).optional().nullable().or(z.literal('')),
});

export const createPassportItemSchema = z.object({
  type: z.enum(['PROJECT', 'CERTIFICATE', 'ACTIVITY'], {
    errorMap: () => ({ message: 'Loại minh chứng không hợp lệ.' }),
  }),
  title: z
    .string({ required_error: 'Vui lòng nhập tiêu đề minh chứng.' })
    .trim()
    .min(3, 'Tiêu đề tối thiểu 3 ký tự.')
    .max(200),
  issuer: z.string().trim().max(160).optional().or(z.literal('')),
  description: z.string().trim().max(1500).optional().or(z.literal('')),
  evidenceUrl: z
    .string()
    .trim()
    .url('Liên kết minh chứng không hợp lệ.')
    .optional()
    .or(z.literal('')),
  achievedAt: z.string().optional().nullable().or(z.literal('')),
  isVisibleOnPublic: z.boolean().optional().default(true),
});

export const updatePassportItemSchema = createPassportItemSchema.partial();

export const verifyPassportItemSchema = z
  .object({
    decision: z.enum(['VERIFIED', 'REJECTED']),
    rejectionReason: z.string().trim().max(500).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (
      data.decision === 'REJECTED' &&
      (!data.rejectionReason || data.rejectionReason.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rejectionReason'],
        message: 'Vui lòng nhập lý do từ chối (tối thiểu 5 ký tự).',
      });
    }
  });

export const createEvaluationSchema = z.object({
  applicationId: z
    .string({ required_error: 'Thiếu mã đơn ứng tuyển.' })
    .min(1, 'Thiếu mã đơn ứng tuyển.'),
  rating: z
    .number({ required_error: 'Vui lòng chọn điểm đánh giá.' })
    .int()
    .min(1)
    .max(5),
  comment: z
    .string({ required_error: 'Vui lòng nhập nhận xét thực tập.' })
    .trim()
    .min(5, 'Nhận xét tối thiểu 5 ký tự.')
    .max(1500),
  period: z.string().trim().max(80).optional().or(z.literal('')),
});
