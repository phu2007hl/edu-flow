import {
  reviewOrgSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from './admin.schema.js';
import * as service from './admin.service.js';

export async function overview(_req, res, next) {
  try {
    const data = await service.getAdminOverview();
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const items = await service.listUsers(req.query, req.user);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const { status } = updateUserStatusSchema.parse(req.body);
    const user = await service.updateUserStatus(req.user, req.params.id, status);
    return res.json({
      success: true,
      message:
        status === 'LOCKED' ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    const { role } = updateUserRoleSchema.parse(req.body);
    const user = await service.updateUserRole(req.user, req.params.id, role);
    return res.json({
      success: true,
      message: 'Đã cập nhật vai trò người dùng.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

export async function listOrganizations(req, res, next) {
  try {
    const items = await service.listOrganizations(req.query, req.user);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function reviewOrganization(req, res, next) {
  try {
    const { decision } = reviewOrgSchema.parse(req.body);
    const org = await service.reviewOrganization(
      req.user,
      req.params.id,
      decision
    );
    return res.json({
      success: true,
      message:
        decision === 'APPROVED'
          ? 'Đã phê duyệt tổ chức và kích hoạt tài khoản đại diện.'
          : 'Đã từ chối hồ sơ tổ chức.',
      data: { organization: org },
    });
  } catch (err) {
    next(err);
  }
}

export async function listLeads(req, res, next) {
  try {
    const items = await service.listLeads(req.user);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}
