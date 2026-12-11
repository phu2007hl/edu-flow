import { z } from 'zod';

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'LOCKED']),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['ADMIN', 'SCHOOL', 'COMPANY', 'STUDENT']),
});

export const reviewOrgSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
});
