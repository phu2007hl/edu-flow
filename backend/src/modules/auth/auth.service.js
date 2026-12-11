import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/errorHandler.js';

const USER_PUBLIC_SELECT = {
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
  schoolName: true,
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
};

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function generatePublicPassportCode() {
  return `EF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      isDemo: user.isDemo,
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      jti: crypto.randomUUID(),
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
}

async function issueSessionTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  const decoded = jwt.decode(refreshToken);
  const expiresAt = new Date(decoded.exp * 1000);

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      userId: user.id,
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
}

export async function registerUser(input) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    throw new AppError('Email này đã được đăng ký.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const isStudent = input.role === 'STUDENT';

  const result = await prisma.$transaction(async (tx) => {
    let organizationId = null;

    let resolvedSchoolName = isStudent ? input.schoolName?.trim() || null : null;

    if (!isStudent) {
      const org = await tx.organization.create({
        data: {
          name: input.organizationName.trim(),
          type: input.role,
          status: 'PENDING',
        },
      });
      organizationId = org.id;
    } else if (input.schoolId) {
      const schoolOrg = await tx.organization.findFirst({
        where: { id: input.schoolId, type: 'SCHOOL', status: 'APPROVED' },
      });
      if (!schoolOrg) {
        throw new AppError('Trường học được chọn không hợp lệ.', 400);
      }
      organizationId = schoolOrg.id;
      resolvedSchoolName = schoolOrg.name;
    } else if (resolvedSchoolName) {
      const matchedSchool = await tx.organization.findFirst({
        where: {
          type: 'SCHOOL',
          status: 'APPROVED',
          name: { equals: resolvedSchoolName, mode: 'insensitive' },
        },
      });
      if (matchedSchool) {
        organizationId = matchedSchool.id;
      }
    }

    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        phone: input.phone || null,
        role: input.role,
        status: isStudent ? 'ACTIVE' : 'PENDING',
        organizationId,
        studentCode: isStudent ? input.studentCode || null : null,
        schoolName: resolvedSchoolName,
        major: isStudent ? input.major || null : null,
        cohort: isStudent ? input.cohort || null : null,
      },
      select: USER_PUBLIC_SELECT,
    });

    if (isStudent) {
      await tx.skillPassport.create({
        data: {
          studentId: user.id,
          publicCode: generatePublicPassportCode(),
          isPublic: false,
        },
      });
    }

    return user;
  });

  if (!isStudent) {
    return {
      user: result,
      requiresApproval: true,
      accessToken: null,
      refreshToken: null,
    };
  }

  const tokens = await issueSessionTokens(result);
  return {
    user: result,
    requiresApproval: false,
    ...tokens,
  };
}

export async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      organization: {
        select: { id: true, name: true, type: true, status: true },
      },
    },
  });

  if (!user) {
    throw new AppError('Email hoặc mật khẩu không chính xác.', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Email hoặc mật khẩu không chính xác.', 401);
  }

  if (user.status === 'LOCKED') {
    throw new AppError(
      'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.',
      403
    );
  }

  if (user.status === 'PENDING') {
    throw new AppError('Tài khoản đang chờ duyệt.', 403);
  }

  const tokens = await issueSessionTokens(user);
  const { passwordHash: _removed, ...safeUser } = user;

  return {
    user: safeUser,
    ...tokens,
  };
}

export async function loginDemoUser(role) {
  const user = await prisma.user.findFirst({
    where: {
      role,
      isDemo: true,
      status: 'ACTIVE',
    },
    include: {
      organization: {
        select: { id: true, name: true, type: true, status: true },
      },
    },
  });

  if (!user) {
    throw new AppError(
      'Không tìm thấy tài khoản demo cho vai trò này. Vui lòng chạy seed dữ liệu.',
      404
    );
  }

  const tokens = await issueSessionTokens(user);
  const { passwordHash: _removed, ...safeUser } = user;

  return {
    user: safeUser,
    ...tokens,
  };
}

export async function refreshSession(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new AppError('Không tìm thấy refresh token.', 401);
  }

  const payload = jwt.verify(rawRefreshToken, env.jwtRefreshSecret);
  const tokenHash = hashToken(rawRefreshToken);

  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: USER_PUBLIC_SELECT,
      },
    },
  });

  if (
    !storedToken ||
    storedToken.revokedAt ||
    storedToken.expiresAt < new Date() ||
    storedToken.userId !== payload.sub
  ) {
    throw new AppError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 401);
  }

  if (storedToken.user.status !== 'ACTIVE') {
    throw new AppError('Tài khoản hiện không khả dụng.', 403);
  }

  // Rotate refresh token
  await prisma.refreshToken.update({
    where: { id: storedToken.id },
    data: { revokedAt: new Date() },
  });

  const tokens = await issueSessionTokens(storedToken.user);
  return {
    user: storedToken.user,
    ...tokens,
  };
}

export async function logoutSession(rawRefreshToken) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
