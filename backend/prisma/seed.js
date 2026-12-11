import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const demoPasswordHash = await bcrypt.hash('EduFlow@2026', 10);

  // 1. Organizations (Mẫu)
  const schoolOrg = await prisma.organization.upsert({
    where: { id: 'org-school-demo' },
    update: {},
    create: {
      id: 'org-school-demo',
      name: 'Trường Đại học Công nghệ EduFlow (Mẫu)',
      type: 'SCHOOL',
      status: 'APPROVED',
      industry: 'Giáo dục Đại học',
      address: 'TP. Hồ Chí Minh',
      description: 'Đơn vị đào tạo khối ngành Công nghệ thông tin và Kinh tế số (Mẫu).',
      isDemo: true,
    },
  });

  const companyOrg = await prisma.organization.upsert({
    where: { id: 'org-company-demo' },
    update: {},
    create: {
      id: 'org-company-demo',
      name: 'Công ty Cổ phần Công nghệ NexusTech (Mẫu)',
      type: 'COMPANY',
      status: 'APPROVED',
      industry: 'Phần mềm & Chuyển đổi số',
      address: 'Quận 1, TP. Hồ Chí Minh',
      description: 'Doanh nghiệp đối tác tiếp nhận thực tập sinh và phối hợp đào tạo (Mẫu).',
      isDemo: true,
    },
  });

  // 2. Demo & Admin Users
  await prisma.user.upsert({
    where: { email: 'admin@eduflow.vn' },
    update: { isDemo: true },
    create: {
      email: 'admin@eduflow.vn',
      passwordHash: demoPasswordHash,
      fullName: 'Quản trị viên Demo (Mẫu)',
      role: 'ADMIN',
      status: 'ACTIVE',
      isDemo: true,
    },
  });

  // Tài khoản Admin thật (chỉ tạo khi có biến môi trường ADMIN_SEED_EMAIL & ADMIN_SEED_PASSWORD)
  const realAdminEmail = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const realAdminPassword = process.env.ADMIN_SEED_PASSWORD;
  if (realAdminEmail && realAdminPassword && realAdminPassword.length >= 8) {
    const realAdminHash = await bcrypt.hash(realAdminPassword, 12);
    await prisma.user.upsert({
      where: { email: realAdminEmail },
      update: {
        passwordHash: realAdminHash,
        role: 'ADMIN',
        status: 'ACTIVE',
        isDemo: false,
      },
      create: {
        email: realAdminEmail,
        passwordHash: realAdminHash,
        fullName: process.env.ADMIN_SEED_NAME?.trim() || 'Quản trị viên Hệ thống',
        role: 'ADMIN',
        status: 'ACTIVE',
        isDemo: false,
      },
    });
  }

  const schoolUser = await prisma.user.upsert({
    where: { email: 'school.demo@eduflow.vn' },
    update: {},
    create: {
      email: 'school.demo@eduflow.vn',
      passwordHash: demoPasswordHash,
      fullName: 'TS. Nguyễn Minh Khoa (Mẫu)',
      phone: '0901000001',
      role: 'SCHOOL',
      status: 'ACTIVE',
      isDemo: true,
      organizationId: schoolOrg.id,
    },
  });

  const companyUser = await prisma.user.upsert({
    where: { email: 'company.demo@eduflow.vn' },
    update: {},
    create: {
      email: 'company.demo@eduflow.vn',
      passwordHash: demoPasswordHash,
      fullName: 'Trần Thu Hà – HRBP (Mẫu)',
      phone: '0901000002',
      role: 'COMPANY',
      status: 'ACTIVE',
      isDemo: true,
      organizationId: companyOrg.id,
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: 'student.demo@eduflow.vn' },
    update: { organizationId: schoolOrg.id },
    create: {
      email: 'student.demo@eduflow.vn',
      passwordHash: demoPasswordHash,
      fullName: 'Lê Hoàng Nam (Mẫu)',
      phone: '0901000003',
      role: 'STUDENT',
      status: 'ACTIVE',
      isDemo: true,
      organizationId: schoolOrg.id,
      studentCode: 'SV2026001',
      major: 'Kỹ thuật Phần mềm',
      cohort: 'K2023',
    },
  });

  // 3. Skill Passport for demo student
  const passport = await prisma.skillPassport.upsert({
    where: { studentId: studentUser.id },
    update: {},
    create: {
      studentId: studentUser.id,
      publicCode: 'EF-DEMO-01',
      isPublic: true,
      headline: 'Sinh viên năm 3 ngành Kỹ thuật Phần mềm (Mẫu)',
      bio: 'Đam mê phát triển sản phẩm Web Full-stack và tham gia các dự án kết nối doanh nghiệp.',
      skills: ['React', 'Node.js', 'PostgreSQL', 'Tailwind CSS', 'Làm việc nhóm'],
      careerTrack: 'Full-stack Web Developer',
    },
  });

  const existingItems = await prisma.passportItem.count({
    where: { passportId: passport.id },
  });

  if (existingItems === 0) {
    await prisma.passportItem.createMany({
      data: [
        {
          passportId: passport.id,
          type: 'PROJECT',
          title: 'Xây dựng cổng thông tin câu lạc bộ sinh viên (Mẫu)',
          issuer: 'Khoa CNTT – ĐH EduFlow (Mẫu)',
          description: 'Phát triển frontend React và API quản lý thành viên.',
          verificationStatus: 'VERIFIED',
          verifiedById: schoolUser.id,
          verifiedAt: new Date(),
        },
        {
          passportId: passport.id,
          type: 'CERTIFICATE',
          title: 'Chứng chỉ Workshop UI/UX thực chiến (Mẫu)',
          issuer: 'NexusTech (Mẫu)',
          description: 'Hoàn thành bài tập thiết kế wireframe và prototype.',
          verificationStatus: 'PENDING',
        },
      ],
    });
  }

  // 4. Sample Partnership (MOU)
  await prisma.partnership.upsert({
    where: { code: 'MOU-2026-001' },
    update: {
      isDemo: true,
      expiresAt: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
    },
    create: {
      code: 'MOU-2026-001',
      title: 'Thỏa thuận hợp tác đào tạo & tiếp nhận thực tập sinh (Mẫu)',
      status: 'ACTIVE',
      signedAt: new Date('2026-01-15'),
      expiresAt: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days left -> triggers 30-day warning!
      scope: 'Tiếp nhận 20 sinh viên thực tập/năm và đồng tổ chức 2 workshop chuyên đề.',
      contactName: 'Trần Thu Hà (Mẫu)',
      contactEmail: 'company.demo@eduflow.vn',
      isDemo: true,
      schoolId: schoolOrg.id,
      companyId: companyOrg.id,
    },
  });

  // 5. Sample Event & JobPost (Mẫu)
  const existingEvents = await prisma.event.count({
    where: { organizationId: schoolOrg.id },
  });
  if (existingEvents === 0) {
    await prisma.event.create({
      data: {
        title: 'Ngày hội Kết nối Doanh nghiệp & Định hướng Nghề nghiệp (Mẫu)',
        description:
          'Sự kiện giao lưu trực tiếp giữa sinh viên năm 3, năm 4 với đội ngũ tuyển dụng và mentor kỹ thuật.',
        location: 'Hội trường A1 – ĐH EduFlow (Mẫu)',
        isOnline: false,
        startAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        capacity: 150,
        status: 'PUBLISHED',
        isDemo: true,
        organizationId: schoolOrg.id,
        createdById: schoolUser.id,
      },
    });
  } else {
    await prisma.event.updateMany({
      where: {
        organizationId: schoolOrg.id,
        title: 'Ngày hội Kết nối Doanh nghiệp & Định hướng Nghề nghiệp (Mẫu)',
      },
      data: { isDemo: true },
    });
  }

  const existingJobs = await prisma.jobPost.count({
    where: { companyId: companyOrg.id },
  });
  if (existingJobs === 0) {
    await prisma.jobPost.create({
      data: {
        title: 'Thực tập sinh Frontend ReactJS (Mẫu)',
        description:
          'Tham gia phát triển giao diện hệ thống SaaS cùng đội ngũ kỹ sư sản phẩm.',
        requirements: 'Nắm vững HTML/CSS, JavaScript ES6+, có kiến thức cơ bản về React.',
        benefits: 'Hỗ trợ phụ cấp thực tập, được mentor 1-1 và xác nhận Skill Passport.',
        location: 'Quận 1, TP. Hồ Chí Minh (Hybrid)',
        salaryRange: '4.000.000 – 6.000.000 VNĐ/tháng',
        jobType: 'INTERNSHIP',
        status: 'APPROVED',
        isDemo: true,
        companyId: companyOrg.id,
        schoolId: schoolOrg.id,
        createdById: companyUser.id,
        reviewedById: schoolUser.id,
        reviewedAt: new Date(),
      },
    });
  } else {
    await prisma.jobPost.updateMany({
      where: {
        companyId: companyOrg.id,
        title: 'Thực tập sinh Frontend ReactJS (Mẫu)',
      },
      data: { isDemo: true, schoolId: schoolOrg.id },
    });
  }

  console.log('Seed dữ liệu mẫu EduFlow hoàn tất.');
}

main()
  .catch((err) => {
    console.error('Lỗi khi chạy seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
