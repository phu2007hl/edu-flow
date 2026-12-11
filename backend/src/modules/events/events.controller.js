import {
  checkinSchema,
  createEventSchema,
  updateEventSchema,
} from './events.schema.js';
import * as service from './events.service.js';

export async function list(req, res, next) {
  try {
    const items = await service.listEvents(req.user, req.query);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const parsed = createEventSchema.parse(req.body);
    const item = await service.createEvent(req.user, parsed);
    return res.status(201).json({
      success: true,
      message:
        req.user.role === 'COMPANY'
          ? 'Đã gửi đề xuất sự kiện tới Nhà trường.'
          : 'Đã tạo và công bố sự kiện mới.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const parsed = updateEventSchema.parse(req.body);
    const item = await service.updateEvent(req.user, req.params.id, parsed);
    return res.json({
      success: true,
      message: 'Đã cập nhật sự kiện.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await service.deleteEvent(req.user, req.params.id);
    return res.json({ success: true, message: 'Đã xóa sự kiện.' });
  } catch (err) {
    next(err);
  }
}

export async function register(req, res, next) {
  try {
    const registration = await service.registerEvent(req.user, req.params.id);
    return res.status(201).json({
      success: true,
      message: 'Đã đăng ký tham gia sự kiện.',
      data: { registration },
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelRegistration(req, res, next) {
  try {
    await service.cancelEventRegistration(req.user, req.params.id);
    return res.json({
      success: true,
      message: 'Đã hủy đăng ký sự kiện.',
    });
  } catch (err) {
    next(err);
  }
}

export async function listRegistrations(req, res, next) {
  try {
    const items = await service.listEventRegistrations(req.user, req.params.id);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function getQrToken(req, res, next) {
  try {
    const data = await service.getRotatingQrToken(req.user, req.params.id);
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function manualCheckin(req, res, next) {
  try {
    const registration = await service.manualCheckinRegistration(
      req.user,
      req.params.id,
      req.params.userId
    );
    return res.json({
      success: true,
      message: 'Đã điểm danh thủ công cho sinh viên.',
      data: { registration },
    });
  } catch (err) {
    next(err);
  }
}

export async function checkin(req, res, next) {
  try {
    const { token } = checkinSchema.parse(req.body);
    const result = await service.checkinWithToken(req.user, token);
    return res.json({
      success: true,
      message: `Điểm danh thành công sự kiện "${result.eventTitle}". Minh chứng đã được thêm vào Skill Passport.`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
