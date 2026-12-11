import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { createNotification } from '../notifications/notifications.service.js';

function parseOptionalDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError('Định dạng ngày không hợp lệ.', 400);
  }
  return date;
}

async function ensureStudentPassport(studentId) {
  let passport = await prisma.skillPassport.findUnique({
    where: { studentId },
  });
  if (!passport) {
    passport = await prisma.skillPassport.create({
      data: {
        studentId,
        publicCode: `EF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`,
        isPublic: false,
      },
    });
  }
  return passport;
}

export async function getMyPassport(user) {
  await ensureStudentPassport(user.id);

  const passport = await prisma.skillPassport.findUnique({
    where: { studentId: user.id },
    include: {
      items: {
        orderBy: { createdAt: 'desc' },
        include: {
          verifiedBy: {
            select: {
              id: true,
              fullName: true,
              role: true,
              organization: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  const evaluations = await prisma.evaluation.findMany({
    where: { studentId: user.id },
    include: {
      company: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return { passport, evaluations };
}

export async function updateMyPassport(user, input) {
  await ensureStudentPassport(user.id);
  return prisma.skillPassport.update({
    where: { studentId: user.id },
    data: {
      ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
      ...(input.headline !== undefined
        ? { headline: input.headline || null }
        : {}),
      ...(input.bio !== undefined ? { bio: input.bio || null } : {}),
      ...(input.skills !== undefined ? { skills: input.skills } : {}),
      ...(input.careerTrack !== undefined
        ? { careerTrack: input.careerTrack || null }
        : {}),
    },
  });
}

export async function addPassportItem(user, input) {
  const passport = await ensureStudentPassport(user.id);

  return prisma.passportItem.create({
    data: {
      passportId: passport.id,
      type: input.type,
      title: input.title,
      issuer: input.issuer || null,
      description: input.description || null,
      evidenceUrl: input.evidenceUrl || null,
      achievedAt: parseOptionalDate(input.achievedAt),
      verificationStatus: 'PENDING',
      isVisibleOnPublic:
        input.isVisibleOnPublic !== undefined ? input.isVisibleOnPublic : true,
    },
  });
}

export async function updatePassportItem(user, itemId, input) {
  const passport = await ensureStudentPassport(user.id);
  const item = await prisma.passportItem.findFirst({
    where: { id: itemId, passportId: passport.id },
  });
  if (!item) {
    throw new AppError('Không tìm thấy minh chứng.', 404);
  }

  const isOnlyVisibilityChange =
    Object.keys(input).length === 1 && input.isVisibleOnPublic !== undefined;

  if (!isOnlyVisibilityChange && item.type === 'INTERNSHIP_EVALUATION') {
    throw new AppError(
      'Không thể chỉnh sửa nội dung đánh giá từ doanh nghiệp.',
      403
    );
  }

  return prisma.passportItem.update({
    where: { id: itemId },
    data: {
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.issuer !== undefined ? { issuer: input.issuer || null } : {}),
      ...(input.description !== undefined
        ? { description: input.description || null }
        : {}),
      ...(input.evidenceUrl !== undefined
        ? { evidenceUrl: input.evidenceUrl || null }
        : {}),
      ...(input.achievedAt !== undefined
        ? { achievedAt: parseOptionalDate(input.achievedAt) }
        : {}),
      ...(input.isVisibleOnPublic !== undefined
        ? { isVisibleOnPublic: input.isVisibleOnPublic }
        : {}),
      ...(!isOnlyVisibilityChange
        ? {
            verificationStatus: 'PENDING',
            verifiedById: null,
            verifiedAt: null,
            rejectionReason: null,
          }
        : {}),
    },
  });
}

export async function deletePassportItem(user, itemId) {
  const passport = await ensureStudentPassport(user.id);
  const item = await prisma.passportItem.findFirst({
    where: { id: itemId, passportId: passport.id },
  });
  if (!item) {
    throw new AppError('Không tìm thấy minh chứng.', 404);
  }
  if (item.type === 'INTERNSHIP_EVALUATION') {
    throw new AppError(
      'Không thể xóa đánh giá thực tập đã xác thực từ doanh nghiệp.',
      403
    );
  }
  await prisma.passportItem.delete({ where: { id: itemId } });
}

// ==========================================
// SCHOOL VERIFICATION
// ==========================================

export async function listPendingItemsForSchool(user) {
  if (!user.organizationId) {
    throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
  }

  return prisma.passportItem.findMany({
    where: {
      verificationStatus: 'PENDING',
      passport: {
        student: {
          organizationId: user.organizationId,
        },
      },
    },
    include: {
      passport: {
        select: {
          publicCode: true,
          student: {
            select: {
              id: true,
              fullName: true,
              studentCode: true,
              major: true,
              cohort: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function verifyPassportItem(
  user,
  itemId,
  { decision, rejectionReason }
) {
  if (!user.organizationId) {
    throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
  }

  const item = await prisma.passportItem.findUnique({
    where: { id: itemId },
    include: {
      passport: {
        select: {
          studentId: true,
          student: { select: { organizationId: true } },
        },
      },
    },
  });

  if (!item) {
    throw new AppError('Không tìm thấy minh chứng.', 404);
  }

  if (item.passport.student.organizationId !== user.organizationId) {
    throw new AppError(
      'Bạn không có quyền xác thực minh chứng của sinh viên trường khác.',
      403
    );
  }

  const updated = await prisma.passportItem.update({
    where: { id: itemId },
    data: {
      verificationStatus: decision,
      verifiedById: user.id,
      verifiedAt: new Date(),
      rejectionReason: decision === 'REJECTED' ? rejectionReason : null,
    },
  });

  await createNotification({
    userId: item.passport.studentId,
    title:
      decision === 'VERIFIED'
        ? 'Minh chứng Skill Passport đã xác thực'
        : 'Minh chứng Skill Passport bị từ chối',
    body:
      decision === 'VERIFIED'
        ? `"${item.title}" đã được Nhà trường xác thực.`
        : `"${item.title}" chưa được xác thực: ${rejectionReason}`,
    link: '/app/student/passport',
  });

  return updated;
}

// ==========================================
// COMPANY EVALUATION -> AUTO-VERIFIED PASSPORT ITEM
// ==========================================

export async function createEvaluation(user, input) {
  if (!user.organizationId) {
    throw new AppError('Tài khoản Doanh nghiệp chưa gắn với tổ chức.', 403);
  }

  const application = await prisma.application.findUnique({
    where: { id: input.applicationId },
    include: {
      job: { select: { id: true, title: true, companyId: true } },
      evaluation: { select: { id: true } },
    },
  });

  if (!application) {
    throw new AppError('Không tìm thấy đơn ứng tuyển.', 404);
  }
  if (application.job.companyId !== user.organizationId) {
    throw new AppError(
      'Bạn chỉ có thể đánh giá sinh viên ứng tuyển vào tin của doanh nghiệp mình.',
      403
    );
  }
  if (application.status !== 'ACCEPTED') {
    throw new AppError(
      'Chỉ có thể đánh giá sinh viên có đơn ứng tuyển ở trạng thái Trúng tuyển.',
      400
    );
  }
  if (application.evaluation) {
    throw new AppError('Đơn ứng tuyển này đã được đánh giá rồi.', 409);
  }

  const company = await prisma.organization.findUnique({
    where: { id: user.organizationId },
    select: { id: true, name: true },
  });

  return prisma.$transaction(async (tx) => {
    const evaluation = await tx.evaluation.create({
      data: {
        studentId: application.studentId,
        evaluatorId: user.id,
        companyId: user.organizationId,
        applicationId: application.id,
        rating: input.rating,
        comment: input.comment,
        period: input.period || null,
      },
    });

    let passport = await tx.skillPassport.findUnique({
      where: { studentId: application.studentId },
    });
    if (!passport) {
      passport = await tx.skillPassport.create({
        data: {
          studentId: application.studentId,
          publicCode: `EF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`,
          isPublic: false,
        },
      });
    }

    const passportItem = await tx.passportItem.create({
      data: {
        passportId: passport.id,
        type: 'INTERNSHIP_EVALUATION',
        title: `Đánh giá thực tập tại ${company.name} (${input.rating}/5)`,
        issuer: company.name,
        description: input.comment,
        achievedAt: new Date(),
        verificationStatus: 'VERIFIED',
        verifiedById: user.id,
        verifiedAt: new Date(),
        isVisibleOnPublic: true,
      },
    });

    return { evaluation, passportItem };
  });
}

// ==========================================
// PUBLIC PASSPORT (/passport/:code)
// ==========================================

export async function getPublicPassportByCode(code) {
  const passport = await prisma.skillPassport.findUnique({
    where: { publicCode: code },
    include: {
      student: {
        select: {
          fullName: true,
          major: true,
          cohort: true,
          organization: { select: { name: true } },
        },
      },
      items: {
        where: { isVisibleOnPublic: true },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          type: true,
          title: true,
          issuer: true,
          description: true,
          evidenceUrl: true,
          achievedAt: true,
          verificationStatus: true,
          verifiedAt: true,
          verifiedBy: {
            select: {
              fullName: true,
              role: true,
              organization: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!passport) {
    throw new AppError('Không tìm thấy Skill Passport với mã này.', 404);
  }
  if (!passport.isPublic) {
    throw new AppError(
      'Hồ sơ năng lực này hiện đang được sinh viên đặt ở chế độ riêng tư.',
      404
    );
  }

  return passport;
}
