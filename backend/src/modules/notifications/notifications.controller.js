import * as service from './notifications.service.js';

export async function list(req, res, next) {
  try {
    const data = await service.listNotifications(req.user);
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function markRead(req, res, next) {
  try {
    const item = await service.markNotificationRead(req.user, req.params.id);
    return res.json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req, res, next) {
  try {
    await service.markAllNotificationsRead(req.user);
    return res.json({
      success: true,
      message: 'Đã đánh dấu tất cả thông báo là đã đọc.',
    });
  } catch (err) {
    next(err);
  }
}
