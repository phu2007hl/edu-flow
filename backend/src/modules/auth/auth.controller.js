import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import {
  demoLoginSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
} from './auth.schema.js';
import {
  loginDemoUser,
  loginUser,
  logoutSession,
  refreshSession,
  registerUser,
} from './auth.service.js';
import { generateCaptcha, verifyCaptcha } from './captcha.service.js';

const REFRESH_COOKIE_NAME = 'eduflow_refresh_token';

function setRefreshCookie(res, refreshToken) {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/api/auth',
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/api/auth',
  });
}

export async function getCaptcha(_req, res, next) {
  try {
    const data = generateCaptcha();
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.parse(req.body);
    verifyCaptcha(parsed.captchaToken, parsed.captchaAnswer);
    const result = await registerUser(parsed);

    if (result.requiresApproval) {
      return res.status(201).json({
        success: true,
        requiresApproval: true,
        message:
          'Đăng ký thành công! Tài khoản Nhà trường/Doanh nghiệp đang chờ quản trị viên phê duyệt.',
        data: { user: result.user },
      });
    }

    setRefreshCookie(res, result.refreshToken);
    return res.status(201).json({
      success: true,
      requiresApproval: false,
      message: 'Đăng ký tài khoản thành công.',
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.parse(req.body);
    verifyCaptcha(parsed.captchaToken, parsed.captchaAnswer);
    const result = await loginUser(parsed);
    setRefreshCookie(res, result.refreshToken);

    return res.json({
      success: true,
      message: 'Đăng nhập thành công.',
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function demoLogin(req, res, next) {
  try {
    const { role } = demoLoginSchema.parse(req.body);
    const result = await loginDemoUser(role);
    setRefreshCookie(res, result.refreshToken);

    return res.json({
      success: true,
      message: 'Đã đăng nhập bằng tài khoản demo.',
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    const result = await refreshSession(rawToken);
    setRefreshCookie(res, result.refreshToken);

    return res.json({
      success: true,
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (err) {
    clearRefreshCookie(res);
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
    await logoutSession(rawToken);
    clearRefreshCookie(res);

    return res.json({
      success: true,
      message: 'Đã đăng xuất.',
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  return res.json({
    success: true,
    data: {
      user: req.user,
    },
  });
}

export async function listApprovedSchools(_req, res, next) {
  try {
    const schools = await prisma.organization.findMany({
      where: { type: 'SCHOOL', status: 'APPROVED' },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    return res.json({ success: true, data: { items: schools } });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    forgotPasswordSchema.parse(req.body);
    return res.status(501).json({
      success: false,
      message: 'Tính năng gửi email đặt lại mật khẩu sắp ra mắt.',
    });
  } catch (err) {
    next(err);
  }
}
