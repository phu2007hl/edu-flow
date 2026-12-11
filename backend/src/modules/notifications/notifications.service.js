import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/errorHandler.js';

export async function createNotification({ userId, title, body, link = null }) {
  if (!userId) return null;
  try {
    return await prisma.notification.create({
      data: { userId, title, body, link },
    });
  } catch {
    return null;
  }
}

export async function listNotifications(user) {
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.notification.count({
      where: { userId: user.id, isRead: false },
    }),
  ]);
  return { items, unreadCount };
}

export async function markNotificationRead(user, id) {
  const existing = await prisma.notification.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    throw new AppError('Không tìm thấy thông báo.', 404);
  }
  return prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });
}

export async function markAllNotificationsRead(user) {
  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  });
}
