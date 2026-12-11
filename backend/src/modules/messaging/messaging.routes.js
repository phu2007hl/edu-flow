import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { getIO } from '../../socket.js';
import { createNotification } from '../notifications/notifications.service.js';
import { safeHttpUrl } from '../../utils/validators.js';

const router = Router();
const guard = [authenticate, requireRole('SCHOOL', 'COMPANY')];

function orderedPair(id1, id2) {
  return id1 < id2 ? [id1, id2] : [id2, id1];
}

// Contacts: SCHOOL sees active COMPANY users; COMPANY sees active SCHOOL users
router.get('/messages/contacts', ...guard, async (req, res, next) => {
  try {
    const targetRole = req.user.role === 'SCHOOL' ? 'COMPANY' : 'SCHOOL';
    const contacts = await prisma.user.findMany({
      where: { role: targetRole, status: 'ACTIVE' },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        organization: { select: { id: true, name: true } },
      },
      orderBy: { fullName: 'asc' },
    });
    return res.json({ success: true, data: { items: contacts } });
  } catch (err) {
    next(err);
  }
});

router.get('/messages/conversations/:partnerId', ...guard, async (req, res, next) => {
  try {
    const partnerId = req.params.partnerId;
    if (partnerId === req.user.id) {
      throw new AppError('Không thể tự nhắn tin với chính mình.', 400);
    }

    const partner = await prisma.user.findFirst({
      where: {
        id: partnerId,
        status: 'ACTIVE',
        role: { in: ['SCHOOL', 'COMPANY'] },
      },
      select: {
        id: true,
        fullName: true,
        role: true,
        organization: { select: { name: true } },
      },
    });
    if (!partner) {
      throw new AppError('Không tìm thấy người liên hệ.', 404);
    }

    const [userAId, userBId] = orderedPair(req.user.id, partnerId);
    let conv = await prisma.conversation.findUnique({
      where: { userAId_userBId: { userAId, userBId } },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 100,
        },
      },
    });

    if (!conv) {
      conv = await prisma.conversation.create({
        data: { userAId, userBId },
        include: { messages: true },
      });
    }

    return res.json({
      success: true,
      data: { conversation: conv, partner },
    });
  } catch (err) {
    next(err);
  }
});

const sendMessageSchema = z.object({
  content: z
    .string({ required_error: 'Vui lòng nhập nội dung tin nhắn.' })
    .trim()
    .min(1, 'Tin nhắn không được để trống.')
    .max(2000),
});

router.post('/messages/conversations/:partnerId', ...guard, async (req, res, next) => {
  try {
    const partnerId = req.params.partnerId;
    const { content } = sendMessageSchema.parse(req.body);

    const partner = await prisma.user.findFirst({
      where: {
        id: partnerId,
        status: 'ACTIVE',
        role: { in: ['SCHOOL', 'COMPANY'] },
      },
    });
    if (!partner) {
      throw new AppError('Không tìm thấy người liên hệ.', 404);
    }

    const [userAId, userBId] = orderedPair(req.user.id, partnerId);
    let conv = await prisma.conversation.findUnique({
      where: { userAId_userBId: { userAId, userBId } },
    });
    if (!conv) {
      conv = await prisma.conversation.create({ data: { userAId, userBId } });
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conv.id,
        senderId: req.user.id,
        content,
      },
    });

    const io = getIO();
    if (io) {
      io.to(`user:${partnerId}`).emit('message:new', {
        conversationId: conv.id,
        message,
      });
      io.to(`user:${req.user.id}`).emit('message:new', {
        conversationId: conv.id,
        message,
      });
    }

    await createNotification({
      userId: partnerId,
      title: `Tin nhắn mới từ ${req.user.fullName}`,
      body: content.slice(0, 120),
      link: partner.role === 'SCHOOL' ? '/app/school/messages' : '/app/company/messages',
    });

    return res.status(201).json({ success: true, data: { message } });
  } catch (err) {
    next(err);
  }
});

// Meetings
const createMeetingSchema = z.object({
  title: z.string().trim().min(3, 'Tiêu đề cuộc họp tối thiểu 3 ký tự.').max(180),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  provider: z.enum(['JITSI', 'GOOGLE_MEET']).default('JITSI'),
  meetingUrl: safeHttpUrl('Link họp không hợp lệ.'),
  scheduledAt: z.string({ required_error: 'Vui lòng chọn thời gian họp.' }),
  durationMin: z.number().int().min(15).max(240).optional().default(45),
});

router.get('/meetings', ...guard, async (req, res, next) => {
  try {
    const items = await prisma.meeting.findMany({
      include: {
        host: {
          select: {
            id: true,
            fullName: true,
            role: true,
            organization: { select: { name: true } },
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

router.post('/meetings', ...guard, async (req, res, next) => {
  try {
    const parsed = createMeetingSchema.parse(req.body);
    const scheduledAt = new Date(parsed.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new AppError('Thời gian họp không hợp lệ.', 400);
    }

    let meetingUrl = parsed.meetingUrl;
    if (parsed.provider === 'JITSI' && !meetingUrl) {
      meetingUrl = `https://meet.jit.si/eduflow-${crypto.randomBytes(6).toString('hex')}`;
    } else if (parsed.provider === 'GOOGLE_MEET' && !meetingUrl) {
      throw new AppError('Vui lòng nhập đường dẫn Google Meet.', 400);
    }

    const meeting = await prisma.meeting.create({
      data: {
        title: parsed.title,
        description: parsed.description || null,
        provider: parsed.provider,
        meetingUrl,
        scheduledAt,
        durationMin: parsed.durationMin,
        hostId: req.user.id,
      },
      include: {
        host: {
          select: {
            id: true,
            fullName: true,
            role: true,
            organization: { select: { name: true } },
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Đã tạo lịch phòng họp trực tuyến.',
      data: { meeting },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/meetings/:id', ...guard, async (req, res, next) => {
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
});

export default router;
