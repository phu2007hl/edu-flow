import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/errorHandler.js';

const QR_ROTATION_MS = 60 * 1000;
const CHECKIN_EARLY_MS = 15 * 60 * 1000;

function parseDate(value, label) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${label} không hợp lệ.`, 400);
  }
  return date;
}

export function getCurrentQrSlot(nowMs = Date.now()) {
  return Math.floor(nowMs / QR_ROTATION_MS);
}

export function signEventQrToken(event, slot = getCurrentQrSlot()) {
  const sig = crypto
    .createHmac('sha256', event.qrCheckinToken)
    .update(String(slot))
    .digest('hex')
    .slice(0, 16);
  return `${event.id}.${slot}.${sig}`;
}

async function grantEventPassportEvidence(tx, { studentId, event, verifierId }) {
  let passport = await tx.skillPassport.findUnique({
    where: { studentId },
  });
  if (!passport) {
    passport = await tx.skillPassport.create({
      data: {
        studentId,
        publicCode: `EF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`,
        isPublic: false,
      },
    });
  }

  const existing = await tx.passportItem.findFirst({
    where: {
      passportId: passport.id,
      type: 'ACTIVITY',
      title: event.title,
    },
  });
  if (existing) return;

  await tx.passportItem.create({
    data: {
      passportId: passport.id,
      type: 'ACTIVITY',
      title: event.title,
      issuer: event.organization?.name || 'Nhà trường',
      description: 'Tham gia và điểm danh sự kiện trên EduFlow.',
      achievedAt: new Date(),
      verificationStatus: 'VERIFIED',
      verifiedById: verifierId,
      verifiedAt: new Date(),
      isVisibleOnPublic: true,
    },
  });
}

export async function listEvents(user, query = {}) {
  const { status = '' } = query;
  const where = {};

  if (user.role === 'SCHOOL') {
    if (!user.organizationId) {
      throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
    }
    where.organizationId = user.organizationId;
    if (status) where.status = status;
  } else if (user.role === 'COMPANY') {
    where.createdById = user.id;
    if (status) where.status = status;
  } else if (user.role === 'STUDENT') {
    if (!user.organizationId) {
      return [];
    }
    where.organizationId = user.organizationId;
    where.status = 'PUBLISHED';
  }

  const events = await prisma.event.findMany({
    where,
    include: {
      organization: { select: { id: true, name: true } },
      createdBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
          organization: { select: { id: true, name: true } },
        },
      },
      _count: { select: { registrations: true } },
      ...(user.role === 'STUDENT'
        ? {
            registrations: {
              where: { userId: user.id },
              select: { id: true, checkedInAt: true, createdAt: true },
            },
          }
        : {}),
    },
    orderBy: { startAt: 'asc' },
  });

  return events.map((ev) => {
    const myRegistration =
      user.role === 'STUDENT' && ev.registrations?.length > 0
        ? ev.registrations[0]
        : null;
    const { registrations: _regs, qrCheckinToken: _secret, ...rest } = ev;
    return {
      ...rest,
      myRegistration,
    };
  });
}

export async function getRotatingQrToken(user, eventId) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) {
    throw new AppError('Không tìm thấy sự kiện.', 404);
  }
  if (event.organizationId !== user.organizationId) {
    throw new AppError(
      'Bạn không có quyền lấy mã QR của sự kiện trường khác.',
      403
    );
  }
  if (event.status !== 'PUBLISHED') {
    throw new AppError('Chỉ sự kiện đang mở mới có mã QR điểm danh.', 400);
  }

  const nowMs = Date.now();
  const slot = getCurrentQrSlot(nowMs);
  const nextSlotMs = (slot + 1) * QR_ROTATION_MS;
  const expiresInSeconds = Math.max(1, Math.ceil((nextSlotMs - nowMs) / 1000));

  return {
    token: signEventQrToken(event, slot),
    slot,
    expiresInSeconds,
  };
}

export async function createEvent(user, input) {
  const startAt = parseDate(input.startAt, 'Thời gian bắt đầu');
  const endAt = parseDate(input.endAt, 'Thời gian kết thúc');
  if (endAt <= startAt) {
    throw new AppError(
      'Thời gian kết thúc phải sau thời gian bắt đầu.',
      400
    );
  }

  let targetSchoolId = user.organizationId;
  let initialStatus = 'PUBLISHED';

  if (user.role === 'COMPANY') {
    if (!input.schoolId) {
      throw new AppError(
        'Vui lòng chọn Nhà trường nhận đề xuất sự kiện.',
        400
      );
    }
    const school = await prisma.organization.findFirst({
      where: { id: input.schoolId, type: 'SCHOOL', status: 'APPROVED' },
    });
    if (!school) {
      throw new AppError('Nhà trường được chọn không hợp lệ.', 404);
    }
    targetSchoolId = school.id;
    initialStatus = 'DRAFT';
  } else if (!targetSchoolId) {
    throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
  }

  const created = await prisma.event.create({
    data: {
      title: input.title,
      description: input.description || null,
      location: input.location || null,
      isOnline: Boolean(input.isOnline),
      meetingUrl: input.meetingUrl || null,
      startAt,
      endAt,
      capacity: input.capacity || null,
      status: initialStatus,
      isDemo: false,
      organizationId: targetSchoolId,
      createdById: user.id,
    },
    include: {
      organization: { select: { id: true, name: true } },
      _count: { select: { registrations: true } },
    },
  });

  const { qrCheckinToken: _secret, ...safe } = created;
  return safe;
}

export async function updateEvent(user, eventId, input) {
  const existing = await prisma.event.findUnique({ where: { id: eventId } });
  if (!existing) {
    throw new AppError('Không tìm thấy sự kiện.', 404);
  }
  if (existing.organizationId !== user.organizationId) {
    throw new AppError(
      'Bạn không có quyền quản lý sự kiện của trường khác.',
      403
    );
  }
  if (user.isDemo && existing.isDemo) {
    throw new AppError(
      'Tài khoản demo không được phép chỉnh sửa dữ liệu mẫu.',
      403
    );
  }

  const updated = await prisma.event.update({
    where: { id: eventId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description || null }
        : {}),
      ...(input.location !== undefined
        ? { location: input.location || null }
        : {}),
      ...(input.isOnline !== undefined ? { isOnline: input.isOnline } : {}),
      ...(input.meetingUrl !== undefined
        ? { meetingUrl: input.meetingUrl || null }
        : {}),
      ...(input.startAt !== undefined
        ? { startAt: parseDate(input.startAt, 'Thời gian bắt đầu') }
        : {}),
      ...(input.endAt !== undefined
        ? { endAt: parseDate(input.endAt, 'Thời gian kết thúc') }
        : {}),
      ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.status === 'REJECTED'
        ? { rejectionReason: input.rejectionReason }
        : input.status === 'PUBLISHED'
          ? { rejectionReason: null }
          : {}),
    },
    include: {
      organization: { select: { id: true, name: true } },
      _count: { select: { registrations: true } },
    },
  });

  const { qrCheckinToken: _secret, ...safe } = updated;
  return safe;
}

export async function deleteEvent(user, eventId) {
  const existing = await prisma.event.findUnique({ where: { id: eventId } });
  if (!existing) {
    throw new AppError('Không tìm thấy sự kiện.', 404);
  }
  if (existing.organizationId !== user.organizationId) {
    throw new AppError(
      'Bạn không có quyền xóa sự kiện của trường khác.',
      403
    );
  }
  if (user.isDemo && existing.isDemo) {
    throw new AppError(
      'Tài khoản demo không được phép xóa dữ liệu mẫu.',
      403
    );
  }

  await prisma.event.delete({ where: { id: eventId } });
}

async function markRegistrationCheckedIn(tx, regId, alreadyCheckedMessage) {
  const result = await tx.eventRegistration.updateMany({
    where: { id: regId, checkedInAt: null },
    data: { checkedInAt: new Date() },
  });
  if (result.count === 0) {
    throw new AppError(alreadyCheckedMessage, 409);
  }
  return tx.eventRegistration.findUnique({ where: { id: regId } });
}

export async function registerEvent(user, eventId) {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw`
      SELECT id, status, "organizationId", capacity
      FROM "Event"
      WHERE id = ${eventId}
      FOR UPDATE
    `;
    const event = rows[0];
    if (!event || event.status !== 'PUBLISHED') {
      throw new AppError('Sự kiện không tồn tại hoặc chưa mở đăng ký.', 404);
    }
    if (event.organizationId !== user.organizationId) {
      throw new AppError(
        'Bạn chỉ có thể đăng ký sự kiện do trường mình tổ chức.',
        403
      );
    }

    const existing = await tx.eventRegistration.findUnique({
      where: { eventId_userId: { eventId, userId: user.id } },
    });
    if (existing) {
      throw new AppError('Bạn đã đăng ký sự kiện này rồi.', 409);
    }

    if (event.capacity) {
      const currentCount = await tx.eventRegistration.count({
        where: { eventId },
      });
      if (currentCount >= event.capacity) {
        throw new AppError('Sự kiện đã đủ số lượng người tham gia.', 400);
      }
    }

    return tx.eventRegistration.create({
      data: { eventId, userId: user.id },
    });
  });
}

export async function cancelEventRegistration(user, eventId) {
  const reg = await prisma.eventRegistration.findUnique({
    where: { eventId_userId: { eventId, userId: user.id } },
  });
  if (!reg) {
    throw new AppError('Bạn chưa đăng ký sự kiện này.', 404);
  }
  if (reg.checkedInAt) {
    throw new AppError('Bạn đã điểm danh sự kiện này, không thể hủy.', 400);
  }
  await prisma.eventRegistration.delete({ where: { id: reg.id } });
}

export async function listEventRegistrations(user, eventId) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) {
    throw new AppError('Không tìm thấy sự kiện.', 404);
  }
  if (event.organizationId !== user.organizationId) {
    throw new AppError(
      'Bạn không có quyền xem danh sách đăng ký của trường khác.',
      403
    );
  }

  return prisma.eventRegistration.findMany({
    where: { eventId },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          studentCode: true,
          major: true,
          cohort: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function manualCheckinRegistration(user, eventId, studentUserId) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { organization: { select: { id: true, name: true } } },
  });
  if (!event) {
    throw new AppError('Không tìm thấy sự kiện.', 404);
  }
  if (event.organizationId !== user.organizationId) {
    throw new AppError(
      'Bạn không có quyền điểm danh cho sự kiện của trường khác.',
      403
    );
  }

  const reg = await prisma.eventRegistration.findUnique({
    where: { eventId_userId: { eventId, userId: studentUserId } },
  });
  if (!reg) {
    throw new AppError('Sinh viên chưa đăng ký sự kiện này.', 404);
  }
  if (reg.checkedInAt) {
    throw new AppError('Sinh viên này đã được điểm danh trước đó.', 409);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await markRegistrationCheckedIn(
      tx,
      reg.id,
      'Sinh viên này đã được điểm danh trước đó.'
    );

    await grantEventPassportEvidence(tx, {
      studentId: studentUserId,
      event,
      verifierId: user.id,
    });

    return updated;
  });
}

export async function checkinWithToken(user, rawToken) {
  const parts = rawToken.split('.');
  if (parts.length !== 3) {
    throw new AppError('Mã QR điểm danh không đúng định dạng.', 400);
  }
  const [eventId, slotStr, providedSig] = parts;
  const slot = Number(slotStr);
  if (!eventId || !Number.isInteger(slot)) {
    throw new AppError('Mã QR điểm danh không hợp lệ.', 400);
  }

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { organization: { select: { id: true, name: true } } },
  });
  if (!event || event.status !== 'PUBLISHED') {
    throw new AppError('Sự kiện không tồn tại hoặc đã đóng.', 404);
  }

  const expectedToken = signEventQrToken(event, slot);
  const expectedSig = expectedToken.split('.')[2];
  const sigMatch =
    providedSig.length === expectedSig.length &&
    crypto.timingSafeEqual(
      Buffer.from(providedSig),
      Buffer.from(expectedSig)
    );

  if (!sigMatch) {
    throw new AppError('Mã QR điểm danh không hợp lệ.', 400);
  }

  const currentSlot = getCurrentQrSlot();
  if (slot !== currentSlot) {
    throw new AppError(
      'Mã QR điểm danh đã hết hạn (mỗi mã chỉ có hiệu lực 60 giây). Vui lòng quét mã mới.',
      400
    );
  }

  const nowMs = Date.now();
  const windowStart = new Date(event.startAt).getTime() - CHECKIN_EARLY_MS;
  const windowEnd = new Date(event.endAt).getTime();
  if (nowMs < windowStart || nowMs > windowEnd) {
    throw new AppError(
      'Ngoài khung giờ điểm danh (chỉ mở từ 15 phút trước khi bắt đầu đến khi kết thúc sự kiện).',
      400
    );
  }

  const reg = await prisma.eventRegistration.findUnique({
    where: { eventId_userId: { eventId: event.id, userId: user.id } },
  });
  if (!reg) {
    throw new AppError('Bạn chưa đăng ký tham gia sự kiện này.', 400);
  }
  if (reg.checkedInAt) {
    throw new AppError('Bạn đã điểm danh sự kiện này rồi.', 409);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const nextReg = await markRegistrationCheckedIn(
      tx,
      reg.id,
      'Bạn đã điểm danh sự kiện này rồi.'
    );

    await grantEventPassportEvidence(tx, {
      studentId: user.id,
      event,
      verifierId: event.createdById,
    });

    return nextReg;
  });

  return { registration: updated, eventTitle: event.title };
}
