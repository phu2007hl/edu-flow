import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { getIO } from '../../socket.js';
import {
  getDownloadPayload,
  uploadValidatedFile,
} from '../../services/storage/storageService.js';
import { createNotification } from '../notifications/notifications.service.js';
import {
  assertPartnershipMember,
  canUsersCommunicate,
  listAllowedContacts,
} from './contactPolicy.js';
import meetingsRoutes from './meetings.routes.js';

const router = Router();
const chatUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const chatRoles = [
  authenticate,
  requireRole('SCHOOL', 'COMPANY', 'STUDENT'),
];

const USER_BASIC_SELECT = {
  id: true,
  fullName: true,
  email: true,
  role: true,
  organizationId: true,
  organization: { select: { id: true, name: true } },
};

function orderedPair(id1, id2) {
  return id1 < id2 ? [id1, id2] : [id2, id1];
}

async function ensureConversationMember(conversationId, user) {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      members: { select: { userId: true, lastReadAt: true } },
      partnership: { select: { id: true, title: true, code: true, schoolId: true, companyId: true } },
      reports: { where: { status: 'OPEN' }, select: { id: true } },
    },
  });
  if (!conv) {
    throw new AppError('Không tìm thấy cuộc trò chuyện.', 404);
  }

  // Admin chỉ xem được khi có báo cáo vi phạm đang mở
  if (user.role === 'ADMIN') {
    if (conv.reports.length === 0) {
      throw new AppError(
        'Quản trị viên chỉ được xem cuộc trò chuyện khi có báo cáo vi phạm.',
        403
      );
    }
    return { conv, isAdminOversight: true };
  }

  const isMember =
    conv.members.some((m) => m.userId === user.id) ||
    conv.userAId === user.id ||
    conv.userBId === user.id;
  if (!isMember) {
    throw new AppError('Bạn không phải thành viên của cuộc trò chuyện này.', 403);
  }

  return { conv, isAdminOversight: false };
}

async function ensureDirectConversation(userAId, userBId) {
  const [orderedA, orderedB] = orderedPair(userAId, userBId);
  let conv = await prisma.conversation.findUnique({
    where: { userAId_userBId: { userAId: orderedA, userBId: orderedB } },
  });
  if (!conv) {
    conv = await prisma.conversation.create({
      data: {
        isGroup: false,
        userAId: orderedA,
        userBId: orderedB,
        members: {
          create: [{ userId: orderedA }, { userId: orderedB }],
        },
      },
    });
  } else {
    // Đảm bảo luôn có bản ghi ConversationMember để tính unread / lastReadAt đồng nhất
    await prisma.conversationMember.createMany({
      data: [
        { conversationId: conv.id, userId: orderedA },
        { conversationId: conv.id, userId: orderedB },
      ],
      skipDuplicates: true,
    });
  }
  return conv;
}

function getConversationMessagePath(role, convId) {
  if (role === 'SCHOOL') return `/app/school/messages?room=${convId}`;
  if (role === 'COMPANY') return `/app/company/messages?room=${convId}`;
  return `/app/student/messages?room=${convId}`;
}

// ==========================================
// CONTACTS & UNREAD SUMMARY
// ==========================================

router.get('/messages/contacts', ...chatRoles, async (req, res, next) => {
  try {
    const items = await listAllowedContacts(req.user);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

router.get('/messages/unread-count', authenticate, async (req, res, next) => {
  try {
    if (req.user.role === 'ADMIN') {
      return res.json({ success: true, data: { unreadCount: 0 } });
    }
    const memberships = await prisma.conversationMember.findMany({
      where: { userId: req.user.id },
      select: { conversationId: true, lastReadAt: true },
    });

    let unreadCount = 0;
    if (memberships.length > 0) {
      const counts = await Promise.all(
        memberships.map((m) =>
          prisma.message.count({
            where: {
              conversationId: m.conversationId,
              senderId: { not: req.user.id },
              createdAt: { gt: m.lastReadAt },
            },
          })
        )
      );
      unreadCount = counts.reduce((sum, c) => sum + c, 0);
    }

    return res.json({ success: true, data: { unreadCount } });
  } catch (err) {
    next(err);
  }
});

// Danh sách tất cả cuộc trò chuyện (1-1 và Nhóm) của người dùng
router.get('/messages/conversations', ...chatRoles, async (req, res, next) => {
  try {
    const convs = await prisma.conversation.findMany({
      where: {
        OR: [
          { members: { some: { userId: req.user.id } } },
          { userAId: req.user.id },
          { userBId: req.user.id },
        ],
      },
      include: {
        partnership: { select: { id: true, title: true, code: true } },
        members: {
          include: { user: { select: USER_BASIC_SELECT } },
        },
        userA: { select: USER_BASIC_SELECT },
        userB: { select: USER_BASIC_SELECT },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: { sender: { select: { id: true, fullName: true } } },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const items = await Promise.all(
      convs.map(async (conv) => {
        const myMember = conv.members.find((m) => m.userId === req.user.id);
        const lastReadAt = myMember?.lastReadAt || new Date(0);
        const unreadCount = await prisma.message.count({
          where: {
            conversationId: conv.id,
            senderId: { not: req.user.id },
            createdAt: { gt: lastReadAt },
          },
        });
        const otherUser = !conv.isGroup
          ? conv.userAId === req.user.id
            ? conv.userB
            : conv.userA
          : null;
        return {
          id: conv.id,
          isGroup: conv.isGroup,
          title: conv.isGroup ? conv.title : otherUser?.fullName || 'Hội thoại',
          partnership: conv.partnership,
          createdById: conv.createdById,
          otherUser,
          members: conv.members.map((m) => m.user),
          lastMessage: conv.messages[0] || null,
          unreadCount,
          updatedAt: conv.updatedAt,
        };
      })
    );

    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// GROUP CONVERSATIONS (MOU-LINKED)
// ==========================================

const createGroupSchema = z.object({
  title: z.string().trim().min(3, 'Tên nhóm tối thiểu 3 ký tự.').max(160),
  partnershipId: z.string().min(1, 'Nhóm trao đổi phải gắn với một hồ sơ MOU.'),
  memberIds: z.array(z.string()).default([]),
});

router.post(
  '/messages/groups',
  authenticate,
  requireRole('SCHOOL', 'COMPANY'),
  async (req, res, next) => {
    try {
      const parsed = createGroupSchema.parse(req.body);
      const partnership = await assertPartnershipMember(
        req.user,
        parsed.partnershipId
      );

      const allowedOrgIds = [
        partnership.schoolId,
        partnership.companyId,
      ].filter(Boolean);

      const uniqueMemberIds = Array.from(
        new Set([req.user.id, ...parsed.memberIds])
      );
      const users = await prisma.user.findMany({
        where: {
          id: { in: uniqueMemberIds },
          status: 'ACTIVE',
          role: { in: ['SCHOOL', 'COMPANY'] },
        },
        select: { id: true, organizationId: true, role: true },
      });

      if (users.length !== uniqueMemberIds.length) {
        throw new AppError(
          'Có thành viên không tồn tại hoặc không hợp lệ.',
          400
        );
      }

      const invalidMember = users.find(
        (u) => !u.organizationId || !allowedOrgIds.includes(u.organizationId)
      );
      if (invalidMember) {
        throw new AppError(
          'Chỉ được thêm thành viên thuộc hai tổ chức trong hồ sơ MOU này.',
          403
        );
      }

      const group = await prisma.conversation.create({
        data: {
          isGroup: true,
          title: parsed.title,
          partnershipId: partnership.id,
          createdById: req.user.id,
          members: {
            create: uniqueMemberIds.map((userId) => ({ userId })),
          },
        },
        include: {
          partnership: { select: { id: true, title: true, code: true } },
          members: { include: { user: { select: USER_BASIC_SELECT } } },
        },
      });

      return res.status(201).json({
        success: true,
        message: 'Đã tạo nhóm trao đổi theo hồ sơ MOU.',
        data: { group },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/messages/groups/:id/members',
  authenticate,
  requireRole('SCHOOL', 'COMPANY'),
  async (req, res, next) => {
    try {
      const { userId } = z.object({ userId: z.string().min(1) }).parse(req.body);
      const { conv } = await ensureConversationMember(req.params.id, req.user);
      if (!conv.isGroup) {
        throw new AppError('Chỉ áp dụng cho nhóm trao đổi.', 400);
      }
      if (conv.createdById !== req.user.id) {
        throw new AppError('Chỉ người tạo nhóm mới có quyền thêm thành viên.', 403);
      }

      const target = await prisma.user.findUnique({
        where: { id: userId },
        select: { ...USER_BASIC_SELECT, status: true },
      });
      if (!target || target.status !== 'ACTIVE') {
        throw new AppError('Không tìm thấy thành viên hợp lệ.', 404);
      }

      const allowedOrgIds = [
        conv.partnership?.schoolId,
        conv.partnership?.companyId,
      ].filter(Boolean);
      if (
        (target.role !== 'SCHOOL' && target.role !== 'COMPANY') ||
        !target.organizationId ||
        !allowedOrgIds.includes(target.organizationId)
      ) {
        throw new AppError(
          'Thành viên phải thuộc hai tổ chức liên quan trong hồ sơ MOU.',
          403
        );
      }

      await prisma.conversationMember.upsert({
        where: { conversationId_userId: { conversationId: conv.id, userId } },
        update: {},
        create: { conversationId: conv.id, userId },
      });

      return res.status(201).json({
        success: true,
        message: `Đã thêm ${target.fullName} vào nhóm.`,
        data: { member: target },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/messages/groups/:id/members/:userId',
  authenticate,
  requireRole('SCHOOL', 'COMPANY'),
  async (req, res, next) => {
    try {
      const { conv } = await ensureConversationMember(req.params.id, req.user);
      if (!conv.isGroup) {
        throw new AppError('Chỉ áp dụng cho nhóm trao đổi.', 400);
      }
      if (conv.createdById !== req.user.id) {
        throw new AppError('Chỉ người tạo nhóm mới có quyền xóa thành viên.', 403);
      }
      if (req.params.userId === req.user.id) {
        throw new AppError('Không thể tự xóa trưởng nhóm khỏi nhóm.', 400);
      }

      await prisma.conversationMember.deleteMany({
        where: { conversationId: conv.id, userId: req.params.userId },
      });

      return res.json({ success: true, message: 'Đã xóa thành viên khỏi nhóm.' });
    } catch (err) {
      next(err);
    }
  }
);

// ==========================================
// MESSAGES READ / PAGINATE / SEND / ATTACHMENTS
// ==========================================

async function loadRoomMessages(convId, beforeId, limit = 30) {
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 30));
  let beforeDate = null;
  if (beforeId) {
    const cursorMsg = await prisma.message.findFirst({
      where: { id: beforeId, conversationId: convId },
      select: { createdAt: true },
    });
    beforeDate = cursorMsg?.createdAt || null;
  }

  const rows = await prisma.message.findMany({
    where: {
      conversationId: convId,
      ...(beforeDate ? { createdAt: { lt: beforeDate } } : {}),
    },
    include: {
      sender: { select: { id: true, fullName: true, role: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: safeLimit + 1,
  });

  const hasMore = rows.length > safeLimit;
  const items = (hasMore ? rows.slice(0, safeLimit) : rows).reverse();
  return { messages: items, hasMore };
}

async function markRoomRead(conv, userId) {
  const now = new Date();
  await prisma.conversationMember.upsert({
    where: { conversationId_userId: { conversationId: conv.id, userId } },
    update: { lastReadAt: now },
    create: { conversationId: conv.id, userId, lastReadAt: now },
  });
  await prisma.message.updateMany({
    where: {
      conversationId: conv.id,
      senderId: { not: userId },
      readAt: null,
    },
    data: { readAt: now },
  });
}

// 1-1 conversation by partnerId (backward compatible + policy enforced)
router.get('/messages/conversations/:partnerId', ...chatRoles, async (req, res, next) => {
  try {
    const partner = await prisma.user.findUnique({
      where: { id: req.params.partnerId },
      select: { ...USER_BASIC_SELECT, status: true },
    });
    if (!partner || partner.status !== 'ACTIVE') {
      throw new AppError('Không tìm thấy người liên hệ.', 404);
    }

    const allowed = await canUsersCommunicate(req.user, partner);
    if (!allowed) {
      throw new AppError(
        'Bạn chưa có mối liên hệ hợp lệ để nhắn tin với tài khoản này.',
        403
      );
    }

    const conv = await ensureDirectConversation(req.user.id, partner.id);
    if (!req.query.before) {
      await markRoomRead(conv, req.user.id);
    }
    const { messages, hasMore } = await loadRoomMessages(
      conv.id,
      req.query.before,
      req.query.limit
    );

    return res.json({
      success: true,
      data: {
        conversation: { id: conv.id, isGroup: false, messages, hasMore },
        partner,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Unified room messages (1-1, group, or Admin oversight when reported)
router.get(
  '/messages/rooms/:conversationId',
  authenticate,
  async (req, res, next) => {
    try {
      const { conv, isAdminOversight } = await ensureConversationMember(
        req.params.conversationId,
        req.user
      );
      if (!isAdminOversight && !req.query.before) {
        await markRoomRead(conv, req.user.id);
      }
      const { messages, hasMore } = await loadRoomMessages(
        conv.id,
        req.query.before,
        req.query.limit
      );
      const members = await prisma.conversationMember.findMany({
        where: { conversationId: conv.id },
        include: { user: { select: USER_BASIC_SELECT } },
      });

      return res.json({
        success: true,
        data: {
          conversation: {
            id: conv.id,
            isGroup: conv.isGroup,
            title: conv.title,
            partnership: conv.partnership,
            createdById: conv.createdById,
            members: members.map((m) => ({
              ...m.user,
              lastReadAt: m.lastReadAt,
            })),
            messages,
            hasMore,
          },
          isAdminOversight,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/messages/rooms/:conversationId/read',
  ...chatRoles,
  async (req, res, next) => {
    try {
      const { conv } = await ensureConversationMember(
        req.params.conversationId,
        req.user
      );
      await markRoomRead(conv, req.user.id);
      const io = getIO();
      if (io) {
        for (const m of conv.members) {
          if (m.userId !== req.user.id) {
            io.to(`user:${m.userId}`).emit('message:read', {
              conversationId: conv.id,
              readerId: req.user.id,
              readAt: new Date().toISOString(),
            });
          }
        }
      }
      return res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

async function handleSendMessage({ conv, sender, content, file }) {
  const trimmed = (content || '').trim();
  if (!trimmed && !file) {
    throw new AppError('Vui lòng nhập nội dung hoặc đính kèm tệp.', 400);
  }
  if (trimmed.length > 2000) {
    throw new AppError('Nội dung tin nhắn tối đa 2000 ký tự.', 400);
  }

  let attachmentMeta = {};
  if (file) {
    const uploaded = await uploadValidatedFile({
      buffer: file.buffer,
      originalName: file.originalname,
      folder: 'chat',
    });
    attachmentMeta = {
      attachmentUrl: uploaded.fileUrl,
      attachmentName: file.originalname,
      attachmentSize: file.size || uploaded.fileSize || null,
      attachmentMime: uploaded.mimeType,
    };
  }

  const message = await prisma.message.create({
    data: {
      conversationId: conv.id,
      senderId: sender.id,
      content: trimmed || null,
      ...attachmentMeta,
    },
    include: {
      sender: { select: { id: true, fullName: true, role: true } },
    },
  });

  await prisma.conversation.update({
    where: { id: conv.id },
    data: { updatedAt: new Date() },
  });

  await markRoomRead(conv, sender.id);

  const members = await prisma.conversationMember.findMany({
    where: { conversationId: conv.id },
    include: { user: { select: { id: true, role: true } } },
  });

  const io = getIO();
  const activeSockets = io ? await io.fetchSockets() : [];

  for (const m of members) {
    if (io) {
      io.to(`user:${m.userId}`).emit('message:new', {
        conversationId: conv.id,
        message,
      });
    }
    if (m.userId !== sender.id) {
      // Kiểm tra xem người nhận có đang mở đúng cuộc trò chuyện này không
      const isViewingThisRoom = activeSockets.some(
        (s) => s.userId === m.userId && s.activeConversationId === conv.id
      );
      if (!isViewingThisRoom) {
        await createNotification({
          userId: m.userId,
          title: conv.isGroup
            ? `Tin nhắn mới trong ${conv.title || 'nhóm trao đổi'}`
            : `Tin nhắn mới từ ${sender.fullName}`,
          body: trimmed
            ? trimmed.slice(0, 120)
            : `Đã gửi tệp đính kèm: ${attachmentMeta.attachmentName}`,
          link: getConversationMessagePath(m.user.role, conv.id),
        });
      }
    }
  }

  return message;
}

// Send 1-1 message by partnerId (JSON or multipart/form-data)
router.post(
  '/messages/conversations/:partnerId',
  ...chatRoles,
  chatUpload.single('file'),
  async (req, res, next) => {
    try {
      const partner = await prisma.user.findUnique({
        where: { id: req.params.partnerId },
        select: { ...USER_BASIC_SELECT, status: true },
      });
      if (!partner || partner.status !== 'ACTIVE') {
        throw new AppError('Không tìm thấy người liên hệ.', 404);
      }

      const allowed = await canUsersCommunicate(req.user, partner);
      if (!allowed) {
        throw new AppError(
          'Bạn chưa có mối liên hệ hợp lệ để nhắn tin với tài khoản này.',
          403
        );
      }

      const conv = await ensureDirectConversation(req.user.id, partner.id);
      const message = await handleSendMessage({
        conv,
        sender: req.user,
        content: req.body?.content,
        file: req.file,
      });

      return res.status(201).json({ success: true, data: { message } });
    } catch (err) {
      next(err);
    }
  }
);

// Send message to any room (1-1 or group)
router.post(
  '/messages/rooms/:conversationId',
  ...chatRoles,
  chatUpload.single('file'),
  async (req, res, next) => {
    try {
      const { conv } = await ensureConversationMember(
        req.params.conversationId,
        req.user
      );
      const message = await handleSendMessage({
        conv,
        sender: req.user,
        content: req.body?.content,
        file: req.file,
      });

      return res.status(201).json({ success: true, data: { message } });
    } catch (err) {
      next(err);
    }
  }
);

// Secure attachment download (only conversation members, or Admin if reported)
router.get(
  '/messages/attachments/:messageId/download',
  authenticate,
  async (req, res, next) => {
    try {
      const msg = await prisma.message.findUnique({
        where: { id: req.params.messageId },
      });
      if (!msg || !msg.attachmentUrl) {
        throw new AppError('Không tìm thấy tệp đính kèm.', 404);
      }
      await ensureConversationMember(msg.conversationId, req.user);

      const { localPath, buffer, redirectUrl } = await getDownloadPayload(
        msg.attachmentUrl
      );
      const fileName = msg.attachmentName || 'tep-dinh-kem';
      res.setHeader(
        'Content-Disposition',
        `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`
      );
      if (localPath) {
        return res.download(localPath, fileName);
      }
      if (buffer) {
        res.setHeader(
          'Content-Type',
          msg.attachmentMime || 'application/octet-stream'
        );
        return res.send(buffer);
      }
      if (redirectUrl) {
        return res.redirect(redirectUrl);
      }
      throw new AppError('Không thể tải tệp đính kèm.', 404);
    } catch (err) {
      next(err);
    }
  }
);

// Report violation -> allows Admin oversight
router.post(
  '/messages/rooms/:conversationId/report',
  ...chatRoles,
  async (req, res, next) => {
    try {
      const { reason } = z
        .object({
          reason: z.string().trim().min(5, 'Vui lòng mô tả lý do báo cáo (tối thiểu 5 ký tự).').max(500),
        })
        .parse(req.body);
      const { conv } = await ensureConversationMember(
        req.params.conversationId,
        req.user
      );
      const report = await prisma.conversationReport.create({
        data: {
          conversationId: conv.id,
          reporterId: req.user.id,
          reason,
        },
      });
      return res.status(201).json({
        success: true,
        message: 'Đã gửi báo cáo vi phạm tới Quản trị viên.',
        data: { report },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/messages/reports',
  authenticate,
  requireRole('ADMIN'),
  async (_req, res, next) => {
    try {
      const items = await prisma.conversationReport.findMany({
        include: {
          reporter: { select: { id: true, fullName: true, role: true } },
          conversation: {
            select: { id: true, isGroup: true, title: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      return res.json({ success: true, data: { items } });
    } catch (err) {
      next(err);
    }
  }
);

// Mount Meetings router (/api/meetings/*)
router.use(meetingsRoutes);

export default router;
