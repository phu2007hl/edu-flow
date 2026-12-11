import { z } from 'zod';

export const createEventSchema = z.object({
  title: z
    .string({ required_error: 'Vui lòng nhập tên sự kiện.' })
    .trim()
    .min(3, 'Tên sự kiện phải có ít nhất 3 ký tự.')
    .max(200),
  description: z.string().trim().max(3000).optional().or(z.literal('')),
  location: z.string().trim().max(200).optional().or(z.literal('')),
  isOnline: z.boolean().optional().default(false),
  meetingUrl: z
    .string()
    .trim()
    .url('Link phòng họp không hợp lệ.')
    .optional()
    .or(z.literal('')),
  startAt: z.string({ required_error: 'Vui lòng chọn thời gian bắt đầu.' }),
  endAt: z.string({ required_error: 'Vui lòng chọn thời gian kết thúc.' }),
  capacity: z
    .union([z.number().int().positive(), z.string(), z.null()])
    .optional()
    .transform((val) => {
      if (val === '' || val === null || val === undefined) return null;
      const n = Number(val);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
    }),
  schoolId: z.string().trim().optional().or(z.literal('')),
});

export const updateEventSchema = createEventSchema
  .partial()
  .extend({
    status: z
      .enum(['DRAFT', 'PUBLISHED', 'COMPLETED', 'CANCELLED', 'REJECTED'])
      .optional(),
    rejectionReason: z.string().trim().max(500).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (
      data.status === 'REJECTED' &&
      (!data.rejectionReason || data.rejectionReason.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rejectionReason'],
        message: 'Vui lòng nhập lý do từ chối đề xuất (tối thiểu 5 ký tự).',
      });
    }
  });

export const checkinSchema = z.object({
  token: z
    .string({ required_error: 'Vui lòng nhập hoặc quét mã QR điểm danh.' })
    .trim()
    .min(4, 'Mã điểm danh không hợp lệ.'),
});
