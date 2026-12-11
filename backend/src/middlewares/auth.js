import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from './errorHandler.js';

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const token = authHeader.slice(7);
    const payload = jwt.verify(token, env.jwtAccessSecret);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        avatarUrl: true,
        role: true,
        status: true,
        isDemo: true,
        organizationId: true,
        studentCode: true,
        major: true,
        cohort: true,
        organization: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
          },
        },
      },
    });

    if (!user) {
      throw new AppError('Tài khoản không tồn tại.', 401);
    }

    if (user.status === 'LOCKED') {
      throw new AppError('Tài khoản của bạn đã bị khóa.', 403);
    }

    if (user.status === 'PENDING') {
      throw new AppError(
        'Tài khoản đang chờ quản trị viên phê duyệt.',
        403
      );
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Chưa xác thực người dùng.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('Bạn không có quyền thực hiện thao tác này.', 403)
      );
    }
    return next();
  };
}
