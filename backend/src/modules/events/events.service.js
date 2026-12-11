import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/errorHandler.js';

function parseDate(value, label) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${label} không hợp lệ.`, 400);
  }
  return date;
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
    const { registrations: _regs, ...rest } = ev;
    return {
      ...rest,
      // Only SCHOOL sees qrCheckinToken to display QR at venue
      qrCheckinToken: user.role === 'SCHOOL' ? ev.qrCheckinToken : undefined,
      myRegistration,
    };
  });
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

  return prisma.event.create({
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

  return prisma.event.update({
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
    },
    include: {
      organization: { select: { id: true, name: true } },
      _count: { select: { registrations: true } },
    },
  });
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

export async function registerEvent(user, eventId) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { _count: { select: { registrations: true } } },
  });
  if (!event || event.status !== 'PUBLISHED') {
    throw new AppError('Sự kiện không tồn tại hoặc chưa mở đăng ký.', 404);
  }
  if (event.organizationId !== user.organizationId) {
    throw new AppError(
      'Bạn chỉ có thể đăng ký sự kiện do trường mình tổ chức.',
      403
    );
  }
  if (event.capacity && event._count.registrations >= event.capacity) {
    throw new AppError('Sự kiện đã đủ số lượng người tham gia.', 400);
  }

  const existing = await prisma.eventRegistration.findUnique({
    where: { eventId_userId: { eventId, userId: user.id } },
  });
  if (existing) {
    throw new AppError('Bạn đã đăng ký sự kiện này rồi.', 409);
  }

  return prisma.eventRegistration.create({
    data: { eventId, userId: user.id },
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

export async function checkinWithToken(user, token) {
  const event = await prisma.event.findUnique({
    where: { qrCheckinToken: token },
  });
  if (!event || event.status !== 'PUBLISHED') {
    throw new AppError('Mã QR điểm danh không hợp lệ hoặc sự kiện đã đóng.', 404);
  }

  const reg = await prisma.eventRegistration.findUnique({
    where: { eventId_userId: { eventId: event.id, userId: user.id } },
  });
  if (!reg) {
    throw new AppError('Bạn chưa đăng ký tham gia sự kiện này.', 400);
  }

  if (reg.checkedInAt) {
    return { registration: reg, eventTitle: event.title, alreadyCheckedIn: true };
  }

  const updated = await prisma.eventRegistration.update({
    where: { id: reg.id },
    data: { checkedInAt: new Date() },
  });

  return { registration: updated, eventTitle: event.title, alreadyCheckedIn: false };
}
