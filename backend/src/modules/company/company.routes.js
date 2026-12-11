import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { safeHttpUrl } from '../../utils/validators.js';

const router = Router();
router.use(authenticate, requireRole('COMPANY'));

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Tên doanh nghiệp tối thiểu 2 ký tự.').max(160),
  industry: z.string().trim().max(120).optional().or(z.literal('')),
  address: z.string().trim().max(200).optional().or(z.literal('')),
  website: safeHttpUrl('Website không đúng định dạng URL.'),
  taxCode: z.string().trim().max(40).optional().or(z.literal('')),
  description: z.string().trim().max(1500).optional().or(z.literal('')),
});

router.get('/overview', async (req, res, next) => {
  try {
    const companyId = req.user.organizationId;
    if (!companyId) {
      throw new AppError('Tài khoản Doanh nghiệp chưa gắn với tổ chức.', 403);
    }

    const [jobsCount, approvedJobsCount, applicationsCount, partnershipsCount] =
      await Promise.all([
        prisma.jobPost.count({ where: { companyId } }),
        prisma.jobPost.count({ where: { companyId, status: 'APPROVED' } }),
        prisma.application.count({ where: { job: { companyId } } }),
        prisma.partnership.count({ where: { companyId } }),
      ]);

    return res.json({
      success: true,
      data: {
        stats: {
          jobsCount,
          approvedJobsCount,
          applicationsCount,
          partnershipsCount,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/profile', async (req, res, next) => {
  try {
    if (!req.user.organizationId) {
      throw new AppError('Tài khoản Doanh nghiệp chưa gắn với tổ chức.', 403);
    }
    const org = await prisma.organization.findUnique({
      where: { id: req.user.organizationId },
    });
    return res.json({ success: true, data: { organization: org } });
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', async (req, res, next) => {
  try {
    if (!req.user.organizationId) {
      throw new AppError('Tài khoản Doanh nghiệp chưa gắn với tổ chức.', 403);
    }
    if (req.user.isDemo) {
      throw new AppError(
        'Tài khoản demo không được phép chỉnh sửa hồ sơ doanh nghiệp mẫu.',
        403
      );
    }
    const parsed = updateProfileSchema.parse(req.body);
    const updated = await prisma.organization.update({
      where: { id: req.user.organizationId },
      data: {
        name: parsed.name,
        industry: parsed.industry || null,
        address: parsed.address || null,
        website: parsed.website || null,
        taxCode: parsed.taxCode || null,
        description: parsed.description || null,
      },
    });
    return res.json({
      success: true,
      message: 'Đã cập nhật hồ sơ doanh nghiệp.',
      data: { organization: updated },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
