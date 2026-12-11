import { z } from 'zod';

export const createJobSchema = z.object({
  title: z
    .string({ required_error: 'Vui lòng nhập tiêu đề vị trí.' })
    .trim()
    .min(3, 'Tiêu đề phải có ít nhất 3 ký tự.')
    .max(180),
  schoolId: z
    .string({ required_error: 'Vui lòng chọn Nhà trường tiếp nhận tin.' })
    .min(1, 'Vui lòng chọn Nhà trường tiếp nhận tin.'),
  description: z
    .string({ required_error: 'Vui lòng nhập mô tả công việc.' })
    .trim()
    .min(10, 'Mô tả công việc tối thiểu 10 ký tự.')
    .max(4000),
  requirements: z.string().trim().max(3000).optional().or(z.literal('')),
  benefits: z.string().trim().max(2000).optional().or(z.literal('')),
  location: z.string().trim().max(160).optional().or(z.literal('')),
  salaryRange: z.string().trim().max(120).optional().or(z.literal('')),
  jobType: z
    .enum(['INTERNSHIP', 'PART_TIME', 'FULL_TIME'])
    .optional()
    .default('INTERNSHIP'),
  deadline: z.string().optional().nullable().or(z.literal('')),
});

export const updateJobSchema = createJobSchema.partial().extend({
  status: z.enum(['CLOSED']).optional(),
});

export const reviewJobSchema = z
  .object({
    decision: z.enum(['APPROVED', 'REJECTED']),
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

export const applyJobSchema = z.object({
  cvId: z.string().trim().optional().nullable().or(z.literal('')),
  coverLetter: z.string().trim().max(2000).optional().or(z.literal('')),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum([
    'SUBMITTED',
    'REVIEWING',
    'INTERVIEW',
    'ACCEPTED',
    'REJECTED',
  ]),
  companyNote: z.string().trim().max(1000).optional().or(z.literal('')),
});
