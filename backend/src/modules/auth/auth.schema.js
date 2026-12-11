import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z
      .string({ required_error: 'Vui lòng nhập email.' })
      .trim()
      .email('Email không đúng định dạng.')
      .toLowerCase(),
    password: z
      .string({ required_error: 'Vui lòng nhập mật khẩu.' })
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự.')
      .max(100, 'Mật khẩu quá dài.'),
    fullName: z
      .string({ required_error: 'Vui lòng nhập họ và tên.' })
      .trim()
      .min(2, 'Họ và tên phải có ít nhất 2 ký tự.')
      .max(120, 'Họ và tên quá dài.'),
    phone: z.string().trim().max(20).optional().or(z.literal('')),
    role: z.enum(['STUDENT', 'SCHOOL', 'COMPANY'], {
      errorMap: () => ({ message: 'Vai trò không hợp lệ.' }),
    }),
    organizationName: z.string().trim().max(160).optional().or(z.literal('')),
    studentCode: z.string().trim().max(40).optional().or(z.literal('')),
    schoolName: z.string().trim().max(160).optional().or(z.literal('')),
    major: z.string().trim().max(120).optional().or(z.literal('')),
    cohort: z.string().trim().max(40).optional().or(z.literal('')),
    schoolId: z.string().trim().optional().or(z.literal('')),
    captchaToken: z.string().optional(),
    captchaAnswer: z.union([z.string(), z.number()]).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      (data.role === 'SCHOOL' || data.role === 'COMPANY') &&
      (!data.organizationName || data.organizationName.trim().length < 2)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['organizationName'],
        message: 'Vui lòng nhập tên Nhà trường hoặc Doanh nghiệp.',
      });
    }
  });

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Vui lòng nhập email.' })
    .trim()
    .email('Email không đúng định dạng.')
    .toLowerCase(),
  password: z
    .string({ required_error: 'Vui lòng nhập mật khẩu.' })
    .min(1, 'Vui lòng nhập mật khẩu.'),
  captchaToken: z.string().optional(),
  captchaAnswer: z.union([z.string(), z.number()]).optional(),
});

export const demoLoginSchema = z.object({
  role: z.enum(['ADMIN', 'SCHOOL', 'COMPANY', 'STUDENT'], {
    errorMap: () => ({ message: 'Vai trò demo không hợp lệ.' }),
  }),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string({ required_error: 'Vui lòng nhập email.' })
    .trim()
    .email('Email không đúng định dạng.')
    .toLowerCase(),
});
