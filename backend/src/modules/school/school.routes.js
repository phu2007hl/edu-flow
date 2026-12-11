import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { createNotification } from '../notifications/notifications.service.js';

const router = Router();
router.use(authenticate, requireRole('SCHOOL'));

router.get('/overview', async (req, res, next) => {
  try {
    const schoolId = req.user.organizationId;
    if (!schoolId) {
      throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
    }

    const [
      partnershipsCount,
      pendingJobsCount,
      eventsCount,
      pendingPassportCount,
      verifiedStudentsCount,
    ] = await Promise.all([
      prisma.partnership.count({ where: { schoolId } }),
      prisma.jobPost.count({ where: { schoolId, status: 'PENDING' } }),
      prisma.event.count({ where: { organizationId: schoolId } }),
      prisma.passportItem.count({
        where: {
          verificationStatus: 'PENDING',
          passport: { student: { organizationId: schoolId } },
        },
      }),
      prisma.user.count({
        where: { role: 'STUDENT', organizationId: schoolId },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        role: req.user.role,
        organization: req.user.organization,
        stats: {
          partnershipsCount,
          pendingJobsCount,
          eventsCount,
          pendingPassportCount,
          verifiedStudentsCount,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/students', async (req, res, next) => {
  try {
    const schoolId = req.user.organizationId;
    if (!schoolId) {
      throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
    }
    const { filter = 'all' } = req.query;

    const where =
      filter === 'verified'
        ? { role: 'STUDENT', organizationId: schoolId }
        : filter === 'pending'
          ? { role: 'STUDENT', organizationId: null }
          : {
              role: 'STUDENT',
              OR: [{ organizationId: schoolId }, { organizationId: null }],
            };

    const students = await prisma.user.findMany({
      where,
      select: {
        id: true,
        fullName: true,
        email: true,
        studentCode: true,
        schoolName: true,
        major: true,
        cohort: true,
        organizationId: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: { items: students } });
  } catch (err) {
    next(err);
  }
});

const verifyStudentSchema = z.object({
  decision: z.enum(['VERIFY', 'UNLINK']),
});

router.patch('/students/:studentId/verify', async (req, res, next) => {
  try {
    const schoolId = req.user.organizationId;
    if (!schoolId) {
      throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
    }
    const { decision } = verifyStudentSchema.parse(req.body);

    const student = await prisma.user.findFirst({
      where: { id: req.params.studentId, role: 'STUDENT' },
    });
    if (!student) {
      throw new AppError('Không tìm thấy sinh viên.', 404);
    }
    if (req.user.isDemo && student.isDemo) {
      throw new AppError(
        'Tài khoản demo không được phép thay đổi trạng thái xác minh của sinh viên mẫu.',
        403
      );
    }
    if (
      student.organizationId &&
      student.organizationId !== schoolId
    ) {
      throw new AppError(
        'Sinh viên này đã được xác minh thuộc trường khác.',
        403
      );
    }

    const school = await prisma.organization.findUnique({
      where: { id: schoolId },
      select: { name: true },
    });

    const updated = await prisma.user.update({
      where: { id: student.id },
      data:
        decision === 'VERIFY'
          ? { organizationId: schoolId, schoolName: school?.name || student.schoolName }
          : { organizationId: null },
      select: {
        id: true,
        fullName: true,
        email: true,
        studentCode: true,
        schoolName: true,
        major: true,
        cohort: true,
        organizationId: true,
      },
    });

    if (decision === 'VERIFY') {
      await createNotification({
        userId: student.id,
        title: 'Đã xác minh trường học',
        body: `Khoa/Trường ${school?.name || ''} đã xác nhận bạn thuộc trường.`,
        link: '/app/student/jobs',
      });
    }

    return res.json({
      success: true,
      message:
        decision === 'VERIFY'
          ? 'Đã xác minh sinh viên thuộc trường.'
          : 'Đã hủy liên kết sinh viên khỏi trường.',
      data: { student: updated },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
