import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';

const router = Router();
router.use(authenticate, requireRole('STUDENT'));

router.get('/overview', async (req, res, next) => {
  try {
    const [
      applicationsCount,
      acceptedCount,
      registrationsCount,
      passport,
    ] = await Promise.all([
      prisma.application.count({ where: { studentId: req.user.id } }),
      prisma.application.count({
        where: { studentId: req.user.id, status: 'ACCEPTED' },
      }),
      prisma.eventRegistration.count({ where: { userId: req.user.id } }),
      prisma.skillPassport.findUnique({
        where: { studentId: req.user.id },
        select: {
          publicCode: true,
          isPublic: true,
          _count: { select: { items: true } },
        },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        stats: {
          applicationsCount,
          acceptedCount,
          registrationsCount,
          passportItemsCount: passport?._count?.items || 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
