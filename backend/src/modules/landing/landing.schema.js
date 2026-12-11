import { z } from 'zod';

export const createLeadSchema = z.object({
  fullName: z
    .string({ required_error: 'Vui lòng nhập họ và tên.' })
    .trim()
    .min(2, 'Họ và tên phải có ít nhất 2 ký tự.')
    .max(120, 'Họ và tên quá dài.'),
  email: z
    .string({ required_error: 'Vui lòng nhập email.' })
    .trim()
    .email('Email không đúng định dạng.')
    .toLowerCase(),
  phone: z.string().trim().max(25, 'Số điện thoại quá dài.').optional().or(z.literal('')),
  organizationName: z
    .string()
    .trim()
    .max(160, 'Tên đơn vị quá dài.')
    .optional()
    .or(z.literal('')),
  roleType: z.enum(['SCHOOL', 'COMPANY', 'STUDENT', 'OTHER'], {
    errorMap: () => ({ message: 'Vui lòng chọn vai trò quan tâm.' }),
  }),
  message: z
    .string()
    .trim()
    .max(1000, 'Nội dung tối đa 1000 ký tự.')
    .optional()
    .or(z.literal('')),
  consentPersonalData: z.literal(true, {
    errorMap: () => ({
      message: 'Vui lòng đồng ý cho phép xử lý dữ liệu cá nhân.',
    }),
  }),
  website: z.string().optional().default(''),
});

export const createQuizResultSchema = z.object({
  answers: z
    .array(z.enum(['tech', 'biz', 'ops', 'creative']))
    .length(5, 'Cần hoàn thành đủ 5 câu hỏi.'),
  topTrack: z.string().trim().min(2).max(160),
  summary: z.string().trim().max(500).optional().or(z.literal('')),
});
