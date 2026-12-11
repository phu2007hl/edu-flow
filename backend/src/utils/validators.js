import { z } from 'zod';

/**
 * Only allow http:// or https:// URLs to prevent javascript:/data: XSS schemes.
 */
export function safeHttpUrl(message = 'Đường dẫn URL không hợp lệ.') {
  return z
    .string()
    .trim()
    .url(message)
    .refine((val) => /^https?:\/\//i.test(val), {
      message: 'Chỉ chấp nhận đường dẫn bắt đầu bằng http:// hoặc https://.',
    })
    .optional()
    .or(z.literal(''));
}
