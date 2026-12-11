import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { safeHttpUrl } from '../../utils/validators.js';
import {
  getDownloadPayload,
  uploadValidatedFile,
} from '../../services/storage/storageService.js';
import { createNotification } from '../notifications/notifications.service.js';
import { assertPartnershipMember, canUsersCommunicate } from './contactPolicy.js';

const router = Router();
const MAX_MINUTES_FILE_BYTES = 10 * 1024 * 1024;
const minutesUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MINUTES_FILE_BYTES },
});

const createMeetingSchema = z.object({
  title: z.string().trim().min(3, 'Tiêu đề cuộc họp tối thiểu 3 ký tự.').max(180),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  provider: z.enum(['JITSI', 'GOOGLE_MEET']).default('JITSI'),
  meetingUrl: safeHttpUrl('Link họp không hợp lệ.'),
  scheduledAt: z.string({ required_error: 'Vui lòng chọn thời gian họp.' }),
  durationMin: z.number().int().min(15).max(240).optional().default(45),
  partnershipId: z.string().optional().nullable().or(z.literal('')),
  inviteeIds: z.array(z.string()).default([]),
});

function getMeetingLinkForRole(role) {
  if (role === 'SCHOOL') return '/app/school/messages?tab=meetings';
  if (role === 'COMPANY') return '/app/company/messages?tab=meetings';
  return '/app/student/messages?tab=meetings';
}

function formatIcsDate(date) {
  return date.toISOString().replaceAll('-', '').replaceAll(':', '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(str = '') {
  return String(str)
    .replaceAll('\\', String.raw`\\`)
    .replaceAll(';', String.raw`\;`)
    .replaceAll(',', String.raw`\,`)
    .replaceAll('\r\n', String.raw`\n`)
    .replaceAll('\n', String.raw`\n`);
}

function buildMeetingDateFilter(filter, now) {
  if (filter === 'upcoming') return [{ scheduledAt: { gte: now } }];
  if (filter === 'past') return [{ scheduledAt: { lt: now } }];
  return [];
}

async function validateMeetingInvitees(host, rawInviteeIds, partnership) {
  const uniqueInviteeIds = Array.from(
    new Set(rawInviteeIds.filter((id) => id && id !== host.id))
  );
  if (uniqueInviteeIds.length === 0) return [];

  const invitees = await prisma.user.findMany({
    where: { id: { in: uniqueInviteeIds }, status: 'ACTIVE' },
    select: {
      id: true,
      fullName: true,
      role: true,
      status: true,
      organizationId: true,
    },
  });
  if (invitees.length !== uniqueInviteeIds.length) {
    throw new AppError('Có người được mời không tồn tại hoặc không khả dụng.', 400);
  }

  const allowedOrgIds = partnership
    ? new Set([partnership.schoolId, partnership.companyId].filter(Boolean))
    : null;

  const checks = await Promise.all(
    invitees.map(async (invitee) => ({
      invitee,
      allowed: await canUsersCommunicate(host, invitee),
    }))
  );

  for (const { invitee, allowed } of checks) {
    if (!allowed) {
      throw new AppError(
        `Không thể mời ${invitee.fullName} do chưa có mối liên hệ hợp lệ.`,
        403
      );
    }
    if (
      allowedOrgIds &&
      (!invitee.organizationId || !allowedOrgIds.has(invitee.organizationId))
    ) {
      throw new AppError(
        `Người được mời ${invitee.fullName} không thuộc hai tổ chức trong hồ sơ MOU này.`,
        403
      );
    }
  }

  return invitees;
}

function resolveMeetingUrl(provider, providedUrl) {
  if (provider === 'JITSI' && !providedUrl) {
    return `https://meet.jit.si/eduflow-${crypto.randomBytes(12).toString('hex')}`;
  }
  if (provider === 'GOOGLE_MEET' && !providedUrl) {
    throw new AppError('Vui lòng nhập đường dẫn Google Meet.', 400);
  }
  return providedUrl;
}

export async function processMeetingReminders() {
  const now = new Date();
  const in30Min = new Date(now.getTime() + 30 * 60 * 1000);
  const dueMeetings = await prisma.meeting.findMany({
    where: {
      reminderSentAt: null,
      scheduledAt: { gt: now, lte: in30Min },
    },
    include: {
      host: { select: { id: true, role: true } },
      invites: {
        where: { status: { in: ['PENDING', 'ACCEPTED'] } },
        include: { user: { select: { id: true, role: true } } },
      },
    },
  });

  if (dueMeetings.length === 0) return 0;

  await prisma.meeting.updateMany({
    where: { id: { in: dueMeetings.map((m) => m.id) } },
    data: { reminderSentAt: now },
  });

  const notifTasks = [];
  for (const m of dueMeetings) {
    const recipients = [
      { id: m.host.id, role: m.host.role },
      ...m.invites.map((inv) => ({ id: inv.user.id, role: inv.user.role })),
    ];
    const timeLabel = m.scheduledAt.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    for (const r of recipients) {
      notifTasks.push(
        createNotification({
          userId: r.id,
          title: `Nhắc lịch họp sắp diễn ra: ${m.title}`,
          body: `Cuộc họp bắt đầu lúc ${timeLabel} (còn dưới 30 phút).`,
          link: getMeetingLinkForRole(r.role),
        })
      );
    }
  }

  await Promise.all(notifTasks);
  return dueMeetings.length;
}

function canAccessMeeting(meeting, user) {
  if (user.role === 'ADMIN') return false;
  if (meeting.hostId === user.id) return true;
  if (meeting.invites?.some((i) => i.userId === user.id)) return true;
  if (meeting.partnership && user.organizationId) {
    return (
      meeting.partnership.schoolId === user.organizationId ||
      meeting.partnership.companyId === user.organizationId
    );
  }
  return false;
}

router.get(
  '/meetings',
  authenticate,
  requireRole('SCHOOL', 'COMPANY', 'STUDENT'),
  async (req, res, next) => {
    try {
      const { filter = 'all', partnershipId = '' } = req.query;
      const now = new Date();

      const accessConditions = [
        { hostId: req.user.id },
        { invites: { some: { userId: req.user.id } } },
      ];
      if (
        req.user.organizationId &&
        (req.user.role === 'SCHOOL' || req.user.role === 'COMPANY')
      ) {
        accessConditions.push({
          partnership: {
            OR: [
              { schoolId: req.user.organizationId },
              { companyId: req.user.organizationId },
            ],
          },
        });
      }

      const where = {
        AND: [
          { OR: accessConditions },
          ...(partnershipId ? [{ partnershipId }] : []),
          ...buildMeetingDateFilter(filter, now),
        ],
      };

      const items = await prisma.meeting.findMany({
        where,
        include: {
          partnership: { select: { id: true, title: true, code: true } },
          host: {
            select: {
              id: true,
              fullName: true,
              role: true,
              organization: { select: { name: true } },
            },
          },
          invites: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  role: true,
                  organization: { select: { name: true } },
                },
              },
            },
          },
        },
        orderBy: { scheduledAt: filter === 'past' ? 'desc' : 'asc' },
      });

      return res.json({ success: true, data: { items } });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/meetings',
  authenticate,
  requireRole('SCHOOL', 'COMPANY'),
  async (req, res, next) => {
    try {
      const parsed = createMeetingSchema.parse(req.body);
      const scheduledAt = new Date(parsed.scheduledAt);
      if (Number.isNaN(scheduledAt.getTime())) {
        throw new AppError('Thời gian họp không hợp lệ.', 400);
      }

      const partnership = parsed.partnershipId
        ? await assertPartnershipMember(req.user, parsed.partnershipId)
        : null;
      const invitees = await validateMeetingInvitees(
        req.user,
        parsed.inviteeIds,
        partnership
      );
      const meetingUrl = resolveMeetingUrl(parsed.provider, parsed.meetingUrl);

      const meeting = await prisma.meeting.create({
        data: {
          title: parsed.title,
          description: parsed.description || null,
          provider: parsed.provider,
          meetingUrl,
          scheduledAt,
          durationMin: parsed.durationMin,
          partnershipId: partnership?.id || null,
          hostId: req.user.id,
          invites:
            invitees.length > 0
              ? {
                  create: invitees.map((inv) => ({
                    userId: inv.id,
                    status: 'PENDING',
                  })),
                }
              : undefined,
        },
        include: {
          partnership: { select: { id: true, title: true, code: true } },
          host: {
            select: {
              id: true,
              fullName: true,
              role: true,
              organization: { select: { name: true } },
            },
          },
          invites: {
            include: {
              user: {
                select: { id: true, fullName: true, email: true, role: true },
              },
            },
          },
        },
      });

      await Promise.all(
        invitees.map((inv) =>
          createNotification({
            userId: inv.id,
            title: `Lời mời họp: ${meeting.title}`,
            body: `${req.user.fullName} mời bạn tham gia cuộc họp lúc ${scheduledAt.toLocaleString('vi-VN')}.`,
            link: getMeetingLinkForRole(inv.role),
          })
        )
      );

      return res.status(201).json({
        success: true,
        message: 'Đã tạo lịch phòng họp trực tuyến.',
        data: { meeting },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/meetings/:id/rsvp',
  authenticate,
  requireRole('SCHOOL', 'COMPANY', 'STUDENT'),
  async (req, res, next) => {
    try {
      const { status } = z
        .object({ status: z.enum(['ACCEPTED', 'DECLINED']) })
        .parse(req.body);

      const invite = await prisma.meetingInvite.findUnique({
        where: {
          meetingId_userId: { meetingId: req.params.id, userId: req.user.id },
        },
        include: {
          meeting: {
            include: { host: { select: { id: true, role: true } } },
          },
        },
      });
      if (!invite) {
        throw new AppError('Bạn không nằm trong danh sách mời của cuộc họp này.', 404);
      }

      const updated = await prisma.meetingInvite.update({
        where: { id: invite.id },
        data: { status, respondedAt: new Date() },
      });

      const actionLabel =
        status === 'ACCEPTED' ? 'xác nhận tham gia' : 'từ chối';
      await createNotification({
        userId: invite.meeting.hostId,
        title: `${req.user.fullName} đã ${actionLabel} cuộc họp`,
        body: invite.meeting.title,
        link: getMeetingLinkForRole(invite.meeting.host.role),
      });

      return res.json({
        success: true,
        message:
          status === 'ACCEPTED'
            ? 'Đã xác nhận tham gia cuộc họp.'
            : 'Đã phản hồi từ chối cuộc họp.',
        data: { invite: updated },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/meetings/:id/minutes',
  authenticate,
  requireRole('SCHOOL', 'COMPANY'),
  minutesUpload.single('file'),
  async (req, res, next) => {
    try {
      const meeting = await prisma.meeting.findUnique({
        where: { id: req.params.id },
        include: { partnership: true },
      });
      if (!meeting) {
        throw new AppError('Không tìm thấy cuộc họp.', 404);
      }
      const isOrgMember =
        meeting.partnership &&
        req.user.organizationId &&
        (meeting.partnership.schoolId === req.user.organizationId ||
          meeting.partnership.companyId === req.user.organizationId);
      if (meeting.hostId !== req.user.id && !isOrgMember) {
        throw new AppError('Bạn không có quyền cập nhật biên bản cuộc họp này.', 403);
      }

      const notes =
        typeof req.body?.notes === 'string' ? req.body.notes.trim() : meeting.notes;

      let fileFields = {};
      if (req.file) {
        const uploaded = await uploadValidatedFile({
          buffer: req.file.buffer,
          originalName: req.file.originalname,
          folder: 'minutes',
        });
        fileFields = {
          minutesFileUrl: uploaded.fileUrl,
          minutesFileName: req.file.originalname,
        };

        if (meeting.partnershipId) {
          await prisma.document.create({
            data: {
              title: `Biên bản: ${meeting.title}`,
              type: 'OTHER',
              fileName: req.file.originalname,
              fileUrl: uploaded.fileUrl,
              fileSize: req.file.size || uploaded.fileSize || 0,
              mimeType: uploaded.mimeType,
              partnershipId: meeting.partnershipId,
              uploadedById: req.user.id,
            },
          });
        }
      }

      const updated = await prisma.meeting.update({
        where: { id: meeting.id },
        data: {
          notes: notes || null,
          ...fileFields,
        },
      });

      return res.json({
        success: true,
        message: 'Đã lưu biên bản cuộc họp.',
        data: { meeting: updated },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/meetings/:id/minutes/download',
  authenticate,
  requireRole('SCHOOL', 'COMPANY', 'STUDENT'),
  async (req, res, next) => {
    try {
      const meeting = await prisma.meeting.findUnique({
        where: { id: req.params.id },
        include: {
          partnership: true,
          invites: { select: { userId: true } },
        },
      });
      if (!meeting?.minutesFileUrl) {
        throw new AppError('Không tìm thấy tệp biên bản.', 404);
      }
      if (!canAccessMeeting(meeting, req.user)) {
        throw new AppError('Bạn không có quyền tải biên bản cuộc họp này.', 403);
      }

      const { localPath, buffer, redirectUrl } = await getDownloadPayload(
        meeting.minutesFileUrl
      );
      const fileName = meeting.minutesFileName || 'bien-ban-cuoc-hop';
      res.setHeader(
        'Content-Disposition',
        `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`
      );
      if (localPath) return res.download(localPath, fileName);
      if (buffer) {
        res.setHeader('Content-Type', 'application/octet-stream');
        return res.send(buffer);
      }
      if (redirectUrl) return res.redirect(redirectUrl);
      throw new AppError('Không thể tải tệp biên bản.', 404);
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/meetings/:id/ics',
  authenticate,
  requireRole('SCHOOL', 'COMPANY', 'STUDENT'),
  async (req, res, next) => {
    try {
      const meeting = await prisma.meeting.findUnique({
        where: { id: req.params.id },
        include: {
          partnership: { select: { title: true, schoolId: true, companyId: true } },
          invites: { select: { userId: true } },
        },
      });
      if (!meeting) {
        throw new AppError('Không tìm thấy cuộc họp.', 404);
      }
      if (!canAccessMeeting(meeting, req.user)) {
        throw new AppError('Bạn không có quyền xuất lịch họp này.', 403);
      }

      const start = new Date(meeting.scheduledAt);
      const end = new Date(start.getTime() + (meeting.durationMin || 45) * 60000);
      const descriptionParts = [
        meeting.description || '',
        meeting.partnership ? `Hồ sơ MOU: ${meeting.partnership.title}` : '',
        `Link tham gia: ${meeting.meetingUrl}`,
      ].filter(Boolean);

      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//EduFlow//Meeting Calendar//VI',
        'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT',
        `UID:${meeting.id}@eduflow.vn`,
        `DTSTAMP:${formatIcsDate(new Date())}`,
        `DTSTART:${formatIcsDate(start)}`,
        `DTEND:${formatIcsDate(end)}`,
        `SUMMARY:${escapeIcsText(meeting.title)}`,
        `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
        `LOCATION:${escapeIcsText(meeting.meetingUrl)}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT30M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Nhắc lịch họp EduFlow trước 30 phút',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');

      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="eduflow-meeting-${meeting.id}.ics"`
      );
      return res.send(ics);
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/meetings/process-reminders',
  authenticate,
  requireRole('SCHOOL', 'COMPANY', 'ADMIN'),
  async (_req, res, next) => {
    try {
      const sentCount = await processMeetingReminders();
      return res.json({ success: true, data: { sentCount } });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/meetings/:id',
  authenticate,
  requireRole('SCHOOL', 'COMPANY'),
  async (req, res, next) => {
    try {
      const meeting = await prisma.meeting.findUnique({
        where: { id: req.params.id },
      });
      if (!meeting) {
        throw new AppError('Không tìm thấy cuộc họp.', 404);
      }
      if (meeting.hostId !== req.user.id) {
        throw new AppError('Chỉ người tạo cuộc họp mới có quyền hủy.', 403);
      }
      await prisma.meeting.delete({ where: { id: meeting.id } });
      return res.json({ success: true, message: 'Đã hủy lịch họp.' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
