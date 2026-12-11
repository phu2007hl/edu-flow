import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Vui lòng nhập email.' })
    .trim()
    .email('Email không đúng định dạng.'),
  password: z
    .string({ required_error: 'Vui lòng nhập mật khẩu.' })
    .min(1, 'Vui lòng nhập mật khẩu.'),
});

export const registerSchema = z
  .object({
    role: z.enum(['STUDENT', 'SCHOOL', 'COMPANY']),
    fullName: z
      .string()
      .trim()
      .min(2, 'Họ và tên phải có ít nhất 2 ký tự.')
      .max(120, 'Họ và tên quá dài.'),
    email: z.string().trim().email('Email không đúng định dạng.'),
    phone: z.string().trim().max(20, 'Số điện thoại quá dài.').optional().or(z.literal('')),
    password: z
      .string()
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự.')
      .max(100, 'Mật khẩu quá dài.'),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu.'),
    organizationName: z.string().trim().max(160).optional().or(z.literal('')),
    studentCode: z.string().trim().max(40).optional().or(z.literal('')),
    schoolName: z.string().trim().max(160).optional().or(z.literal('')),
    major: z.string().trim().max(120).optional().or(z.literal('')),
    cohort: z.string().trim().max(40).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Mật khẩu xác nhận không khớp.',
      });
    }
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

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Email không đúng định dạng.'),
});
