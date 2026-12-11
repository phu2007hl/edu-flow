import {
  createEvaluationSchema,
  createPassportItemSchema,
  updatePassportItemSchema,
  updatePassportSchema,
  verifyPassportItemSchema,
} from './passport.schema.js';
import * as service from './passport.service.js';

export async function getMyPassport(req, res, next) {
  try {
    const data = await service.getMyPassport(req.user);
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateMyPassport(req, res, next) {
  try {
    const parsed = updatePassportSchema.parse(req.body);
    const passport = await service.updateMyPassport(req.user, parsed);
    return res.json({
      success: true,
      message: 'Đã cập nhật hồ sơ Skill Passport.',
      data: { passport },
    });
  } catch (err) {
    next(err);
  }
}

export async function addItem(req, res, next) {
  try {
    const parsed = createPassportItemSchema.parse(req.body);
    const item = await service.addPassportItem(req.user, parsed);
    return res.status(201).json({
      success: true,
      message: 'Đã thêm minh chứng (đang chờ Khoa xác thực).',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateItem(req, res, next) {
  try {
    const parsed = updatePassportItemSchema.parse(req.body);
    const item = await service.updatePassportItem(
      req.user,
      req.params.itemId,
      parsed
    );
    return res.json({
      success: true,
      message: 'Đã cập nhật minh chứng.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteItem(req, res, next) {
  try {
    await service.deletePassportItem(req.user, req.params.itemId);
    return res.json({ success: true, message: 'Đã xóa minh chứng.' });
  } catch (err) {
    next(err);
  }
}

export async function listPendingForSchool(req, res, next) {
  try {
    const items = await service.listPendingItemsForSchool(req.user);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function verifyItem(req, res, next) {
  try {
    const parsed = verifyPassportItemSchema.parse(req.body);
    const item = await service.verifyPassportItem(
      req.user,
      req.params.itemId,
      parsed
    );
    return res.json({
      success: true,
      message:
        parsed.decision === 'VERIFIED'
          ? 'Đã xác thực minh chứng.'
          : 'Đã từ chối minh chứng.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function createEvaluation(req, res, next) {
  try {
    const parsed = createEvaluationSchema.parse(req.body);
    const result = await service.createEvaluation(req.user, parsed);
    return res.status(201).json({
      success: true,
      message:
        'Đã gửi đánh giá thực tập và ghi nhận minh chứng xác thực vào Skill Passport.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicPassport(req, res, next) {
  try {
    const passport = await service.getPublicPassportByCode(req.params.code);
    return res.json({ success: true, data: { passport } });
  } catch (err) {
    next(err);
  }
}
