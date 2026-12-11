import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function resetDemoData() {
  const demoUsers = await prisma.user.findMany({
    where: { isDemo: true },
    select: { id: true, organizationId: true },
  });
  const demoUserIds = demoUsers.map((u) => u.id);
  const demoOrgIds = demoUsers.map((u) => u.organizationId).filter(Boolean);

  // Remove non-seeded records created during demo sessions
  await prisma.application.deleteMany({
    where: { studentId: { in: demoUserIds } },
  });
  await prisma.cV.deleteMany({
    where: { studentId: { in: demoUserIds } },
  });
  await prisma.partnership.deleteMany({
    where: { schoolId: { in: demoOrgIds }, isDemo: false },
  });
  await prisma.jobPost.deleteMany({
    where: { companyId: { in: demoOrgIds }, isDemo: false },
  });
  await prisma.event.deleteMany({
    where: { organizationId: { in: demoOrgIds }, isDemo: false },
  });

  // Restore seeded MOU-2026-001 expiry & title
  await prisma.partnership.updateMany({
    where: { code: 'MOU-2026-001', isDemo: true },
    data: {
      title: 'Thỏa thuận hợp tác đào tạo & tiếp nhận thực tập sinh (Mẫu)',
      status: 'ACTIVE',
      expiresAt: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.$disconnect();

  // Re-run seed to ensure all demo accounts & sample records exist
  execSync('node prisma/seed.js', { stdio: 'inherit' });
  console.log('Đã khôi phục dữ liệu demo về trạng thái seed ban đầu.');
}

resetDemoData().catch(async (err) => {
  console.error('Lỗi khi khôi phục dữ liệu demo:', err);
  await prisma.$disconnect();
  process.exit(1);
});
