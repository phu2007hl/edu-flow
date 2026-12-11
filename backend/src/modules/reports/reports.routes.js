import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';

const router = Router();
router.use(authenticate, requireRole('SCHOOL'));

async function buildSchoolReport(schoolId) {
  const [
    totalPartnerships,
    activePartnerships,
    totalEvents,
    totalRegistrations,
    totalCheckins,
    totalJobs,
    approvedJobs,
    totalApplications,
    acceptedApplications,
    verifiedPassportsCount,
  ] = await Promise.all([
    prisma.partnership.count({ where: { schoolId } }),
    prisma.partnership.count({ where: { schoolId, status: 'ACTIVE' } }),
    prisma.event.count({ where: { organizationId: schoolId } }),
    prisma.eventRegistration.count({
      where: { event: { organizationId: schoolId } },
    }),
    prisma.eventRegistration.count({
      where: { event: { organizationId: schoolId }, checkedInAt: { not: null } },
    }),
    prisma.jobPost.count({ where: { schoolId } }),
    prisma.jobPost.count({ where: { schoolId, status: 'APPROVED' } }),
    prisma.application.count({ where: { job: { schoolId } } }),
    prisma.application.count({
      where: { job: { schoolId }, status: 'ACCEPTED' },
    }),
    prisma.passportItem.count({
      where: {
        verificationStatus: 'VERIFIED',
        passport: { student: { organizationId: schoolId } },
      },
    }),
  ]);

  const acceptanceRate =
    totalApplications > 0
      ? Math.round((acceptedApplications / totalApplications) * 100)
      : 0;

  return {
    partnerships: { total: totalPartnerships, active: activePartnerships },
    events: {
      total: totalEvents,
      registrations: totalRegistrations,
      checkins: totalCheckins,
    },
    recruitment: {
      totalJobs,
      approvedJobs,
      totalApplications,
      acceptedApplications,
      acceptanceRate,
    },
    passports: {
      verifiedItems: verifiedPassportsCount,
    },
  };
}

router.get('/school', async (req, res, next) => {
  try {
    if (!req.user.organizationId) {
      throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
    }
    const report = await buildSchoolReport(req.user.organizationId);
    return res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
});

router.get('/school/export', async (req, res, next) => {
  try {
    if (!req.user.organizationId) {
      throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
    }
    const report = await buildSchoolReport(req.user.organizationId);
    const rows = [
      ['Chỉ số', 'Giá trị'],
      ['Tổng số hồ sơ hợp tác (MOU/MOA)', report.partnerships.total],
      ['Hồ sơ hợp tác đang hiệu lực', report.partnerships.active],
      ['Tổng số sự kiện', report.events.total],
      ['Lượt đăng ký sự kiện', report.events.registrations],
      ['Lượt điểm danh sự kiện', report.events.checkins],
      ['Tổng tin tuyển dụng gửi về trường', report.recruitment.totalJobs],
      ['Tin tuyển dụng đã duyệt', report.recruitment.approvedJobs],
      ['Tổng lượt sinh viên ứng tuyển', report.recruitment.totalApplications],
      ['Số sinh viên trúng tuyển', report.recruitment.acceptedApplications],
      ['Tỷ lệ trúng tuyển (%)', report.recruitment.acceptanceRate],
      ['Minh chứng Skill Passport đã xác thực', report.passports.verifiedItems],
    ];

    const csvContent =
      '\uFEFF' + rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="eduflow-bao-cao.csv"'
    );
    return res.send(csvContent);
  } catch (err) {
    next(err);
  }
});

export default router;
