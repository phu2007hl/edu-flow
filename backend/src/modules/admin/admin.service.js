import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/errorHandler.js';

function assertRealAdmin(adminUser) {
  if (adminUser?.isDemo) {
    throw new AppError(
      'Tài khoản Admin demo chỉ được phép xem dữ liệu mẫu, không thể thay đổi dữ liệu hệ thống.',
      403
    );
  }
}

export async function getAdminOverview() {
  const [
    totalUsers,
    pendingOrgs,
    totalOrgs,
    totalLeads,
    totalPartnerships,
    totalJobs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.organization.count({ where: { status: 'PENDING' } }),
    prisma.organization.count(),
    prisma.lead.count(),
    prisma.partnership.count(),
    prisma.jobPost.count(),
  ]);

  return {
    totalUsers,
    pendingOrgs,
    totalOrgs,
    totalLeads,
    totalPartnerships,
    totalJobs,
  };
}

export async function listUsers(query = {}, adminUser = null) {
  const { q = '', role = '', status = '' } = query;
  const trimmedQ = q.trim();

  return prisma.user.findMany({
    where: {
      ...(adminUser?.isDemo ? { isDemo: true } : {}),
      ...(role ? { role } : {}),
      ...(status ? { status } : {}),
      ...(trimmedQ
        ? {
            OR: [
              { fullName: { contains: trimmedQ, mode: 'insensitive' } },
              { email: { contains: trimmedQ, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      role: true,
      status: true,
      isDemo: true,
      schoolName: true,
      organization: { select: { id: true, name: true, type: true, status: true } },
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateUserStatus(adminUser, targetUserId, status) {
  assertRealAdmin(adminUser);
  if (adminUser.id === targetUserId) {
    throw new AppError('Không thể tự khóa tài khoản đang đăng nhập.', 400);
  }
  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) {
    throw new AppError('Không tìm thấy tài khoản.', 404);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: targetUserId },
      data: { status },
      select: { id: true, email: true, fullName: true, role: true, status: true },
    });

    if (status === 'LOCKED') {
      await tx.refreshToken.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return updated;
  });
}

export async function updateUserRole(adminUser, targetUserId, role) {
  assertRealAdmin(adminUser);
  if (adminUser.id === targetUserId && role !== 'ADMIN') {
    throw new AppError('Không thể tự hạ quyền tài khoản đang đăng nhập.', 400);
  }
  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) {
    throw new AppError('Không tìm thấy tài khoản.', 404);
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { role },
    select: { id: true, email: true, fullName: true, role: true, status: true },
  });
}

export async function listOrganizations(query = {}, adminUser = null) {
  const { status = '' } = query;
  return prisma.organization.findMany({
    where: {
      ...(adminUser?.isDemo ? { isDemo: true } : {}),
      ...(status ? { status } : {}),
    },
    include: {
      users: {
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          status: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function reviewOrganization(adminUser, orgId, decision) {
  assertRealAdmin(adminUser);
  const org = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!org) {
    throw new AppError('Không tìm thấy tổ chức.', 404);
  }

  return prisma.$transaction(async (tx) => {
    const updatedOrg = await tx.organization.update({
      where: { id: orgId },
      data: { status: decision },
    });

    if (decision === 'APPROVED') {
      await tx.user.updateMany({
        where: { organizationId: orgId, status: 'PENDING' },
        data: { status: 'ACTIVE' },
      });
    } else if (decision === 'REJECTED') {
      await tx.user.updateMany({
        where: { organizationId: orgId, status: 'PENDING' },
        data: { status: 'LOCKED' },
      });
    }

    return updatedOrg;
  });
}

export async function listLeads(adminUser = null) {
  if (adminUser?.isDemo) {
    return [];
  }
  return prisma.lead.findMany({
    orderBy: { createdAt: 'desc' },
  });
}
