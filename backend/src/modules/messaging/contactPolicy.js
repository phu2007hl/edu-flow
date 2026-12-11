import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/errorHandler.js';

/**
 * Kiểm tra quy tắc liên hệ giữa 2 người dùng:
 * - ADMIN: không tham gia trò chuyện/mời họp thông thường.
 * - STUDENT <-> STUDENT: không hỗ trợ.
 * - SCHOOL <-> COMPANY: có MOU, hoặc có JobPost/Event đề xuất giữa 2 tổ chức.
 * - COMPANY <-> STUDENT: sinh viên đã ứng tuyển vào tin của doanh nghiệp.
 * - SCHOOL <-> STUDENT: sinh viên đã được xác minh thuộc trường đó.
 */
export async function canUsersCommunicate(userA, userB) {
  if (!userA || !userB || userA.id === userB.id) return false;
  if (userA.status !== 'ACTIVE' || userB.status !== 'ACTIVE') return false;
  if (userA.role === 'ADMIN' || userB.role === 'ADMIN') return false;
  if (userA.role === 'STUDENT' && userB.role === 'STUDENT') return false;

  const pair = [userA, userB];
  const schoolUser = pair.find((u) => u.role === 'SCHOOL');
  const companyUser = pair.find((u) => u.role === 'COMPANY');
  const studentUser = pair.find((u) => u.role === 'STUDENT');

  // 1. SCHOOL <-> COMPANY
  if (schoolUser && companyUser) {
    if (!schoolUser.organizationId || !companyUser.organizationId) {
      return false;
    }
    const schoolId = schoolUser.organizationId;
    const companyId = companyUser.organizationId;

    const [partnership, jobPost, companyEvent] = await Promise.all([
      prisma.partnership.findFirst({
        where: { schoolId, companyId },
        select: { id: true },
      }),
      prisma.jobPost.findFirst({
        where: { schoolId, companyId },
        select: { id: true },
      }),
      prisma.event.findFirst({
        where: {
          organizationId: schoolId,
          createdBy: { organizationId: companyId },
        },
        select: { id: true },
      }),
    ]);

    return Boolean(partnership || jobPost || companyEvent);
  }

  // 2. COMPANY <-> STUDENT
  if (companyUser && studentUser) {
    if (!companyUser.organizationId) return false;
    const app = await prisma.application.findFirst({
      where: {
        studentId: studentUser.id,
        job: { companyId: companyUser.organizationId },
      },
      select: { id: true },
    });
    return Boolean(app);
  }

  // 3. SCHOOL <-> STUDENT
  if (schoolUser && studentUser) {
    return Boolean(
      schoolUser.organizationId &&
        studentUser.organizationId &&
        schoolUser.organizationId === studentUser.organizationId
    );
  }

  return false;
}

export async function listAllowedContacts(currentUser) {
  if (!currentUser || currentUser.role === 'ADMIN') {
    return [];
  }

  const selectFields = {
    id: true,
    fullName: true,
    email: true,
    role: true,
    organizationId: true,
    organization: { select: { id: true, name: true, type: true } },
  };

  if (currentUser.role === 'SCHOOL') {
    if (!currentUser.organizationId) return [];
    const schoolId = currentUser.organizationId;

    const [partnerships, jobs, events] = await Promise.all([
      prisma.partnership.findMany({
        where: { schoolId, companyId: { not: null } },
        select: { companyId: true },
      }),
      prisma.jobPost.findMany({
        where: { schoolId },
        select: { companyId: true },
      }),
      prisma.event.findMany({
        where: { organizationId: schoolId },
        select: { createdBy: { select: { organizationId: true, role: true } } },
      }),
    ]);

    const companyOrgIds = Array.from(
      new Set([
        ...partnerships.map((p) => p.companyId).filter(Boolean),
        ...jobs.map((j) => j.companyId).filter(Boolean),
        ...events
          .filter((e) => e.createdBy?.role === 'COMPANY')
          .map((e) => e.createdBy?.organizationId)
          .filter(Boolean),
      ])
    );

    const [companyUsers, schoolStudents] = await Promise.all([
      companyOrgIds.length > 0
        ? prisma.user.findMany({
            where: {
              role: 'COMPANY',
              status: 'ACTIVE',
              organizationId: { in: companyOrgIds },
            },
            select: selectFields,
            orderBy: { fullName: 'asc' },
          })
        : [],
      prisma.user.findMany({
        where: {
          role: 'STUDENT',
          status: 'ACTIVE',
          organizationId: schoolId,
        },
        select: selectFields,
        orderBy: { fullName: 'asc' },
      }),
    ]);

    return [...companyUsers, ...schoolStudents];
  }

  if (currentUser.role === 'COMPANY') {
    if (!currentUser.organizationId) return [];
    const companyId = currentUser.organizationId;

    const [partnerships, jobs, events, applications] = await Promise.all([
      prisma.partnership.findMany({
        where: { companyId },
        select: { schoolId: true },
      }),
      prisma.jobPost.findMany({
        where: { companyId },
        select: { schoolId: true },
      }),
      prisma.event.findMany({
        where: { createdBy: { organizationId: companyId } },
        select: { organizationId: true },
      }),
      prisma.application.findMany({
        where: { job: { companyId } },
        select: { studentId: true },
      }),
    ]);

    const schoolOrgIds = Array.from(
      new Set([
        ...partnerships.map((p) => p.schoolId).filter(Boolean),
        ...jobs.map((j) => j.schoolId).filter(Boolean),
        ...events.map((e) => e.organizationId).filter(Boolean),
      ])
    );
    const studentIds = Array.from(
      new Set(applications.map((a) => a.studentId).filter(Boolean))
    );

    const [schoolUsers, applicantStudents] = await Promise.all([
      schoolOrgIds.length > 0
        ? prisma.user.findMany({
            where: {
              role: 'SCHOOL',
              status: 'ACTIVE',
              organizationId: { in: schoolOrgIds },
            },
            select: selectFields,
            orderBy: { fullName: 'asc' },
          })
        : [],
      studentIds.length > 0
        ? prisma.user.findMany({
            where: {
              role: 'STUDENT',
              status: 'ACTIVE',
              id: { in: studentIds },
            },
            select: selectFields,
            orderBy: { fullName: 'asc' },
          })
        : [],
    ]);

    return [...schoolUsers, ...applicantStudents];
  }

  if (currentUser.role === 'STUDENT') {
    const applications = await prisma.application.findMany({
      where: { studentId: currentUser.id },
      select: { job: { select: { companyId: true } } },
    });
    const companyOrgIds = Array.from(
      new Set(applications.map((a) => a.job?.companyId).filter(Boolean))
    );

    const [schoolUsers, companyUsers] = await Promise.all([
      currentUser.organizationId
        ? prisma.user.findMany({
            where: {
              role: 'SCHOOL',
              status: 'ACTIVE',
              organizationId: currentUser.organizationId,
            },
            select: selectFields,
            orderBy: { fullName: 'asc' },
          })
        : [],
      companyOrgIds.length > 0
        ? prisma.user.findMany({
            where: {
              role: 'COMPANY',
              status: 'ACTIVE',
              organizationId: { in: companyOrgIds },
            },
            select: selectFields,
            orderBy: { fullName: 'asc' },
          })
        : [],
    ]);

    return [...schoolUsers, ...companyUsers];
  }

  return [];
}

export async function assertPartnershipMember(user, partnershipId) {
  const partnership = await prisma.partnership.findUnique({
    where: { id: partnershipId },
    select: {
      id: true,
      title: true,
      code: true,
      schoolId: true,
      companyId: true,
    },
  });
  if (!partnership) {
    throw new AppError('Không tìm thấy hồ sơ hợp tác (MOU).', 404);
  }
  const belongs =
    user.organizationId &&
    (user.organizationId === partnership.schoolId ||
      (partnership.companyId && user.organizationId === partnership.companyId));
  if (!belongs) {
    throw new AppError(
      'Bạn không thuộc Nhà trường hoặc Doanh nghiệp của hồ sơ MOU này.',
      403
    );
  }
  return partnership;
}
