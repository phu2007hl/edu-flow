import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/errorHandler.js';
import {
  deleteStoredFile,
  getDownloadPayload,
  uploadValidatedFile,
} from '../../services/storage/storageService.js';
import { createNotification } from '../notifications/notifications.service.js';

function parseOptionalDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError('Định dạng ngày không hợp lệ.', 400);
  }
  return date;
}

export async function listApprovedSchools() {
  return prisma.organization.findMany({
    where: { type: 'SCHOOL', status: 'APPROVED' },
    select: { id: true, name: true, address: true },
    orderBy: { name: 'asc' },
  });
}

export async function listJobs(user, query = {}) {
  const { q = '', status = '', jobType = '' } = query;
  const trimmedQ = q.trim();

  const where = {
    ...(jobType ? { jobType } : {}),
    ...(trimmedQ
      ? {
          OR: [
            { title: { contains: trimmedQ, mode: 'insensitive' } },
            { description: { contains: trimmedQ, mode: 'insensitive' } },
            { company: { name: { contains: trimmedQ, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  if (user.role === 'STUDENT') {
    if (!user.organizationId) {
      return [];
    }
    where.status = 'APPROVED';
    where.schoolId = user.organizationId;
  } else if (user.role === 'COMPANY') {
    if (!user.organizationId) {
      throw new AppError('Tài khoản Doanh nghiệp chưa gắn với tổ chức.', 403);
    }
    where.companyId = user.organizationId;
    if (status) where.status = status;
  } else if (user.role === 'SCHOOL') {
    if (!user.organizationId) {
      throw new AppError('Tài khoản Nhà trường chưa gắn với tổ chức.', 403);
    }
    where.schoolId = user.organizationId;
    if (status) where.status = status;
  }

  const jobs = await prisma.jobPost.findMany({
    where,
    include: {
      company: {
        select: { id: true, name: true, industry: true, address: true },
      },
      school: {
        select: { id: true, name: true },
      },
      _count: {
        select: { applications: true },
      },
      ...(user.role === 'STUDENT'
        ? {
            applications: {
              where: { studentId: user.id },
              select: { id: true, status: true },
            },
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
  });

  return jobs.map((job) => {
    const myApp =
      user.role === 'STUDENT' && job.applications?.length > 0
        ? job.applications[0]
        : null;
    const { applications: _apps, ...rest } = job;
    return {
      ...rest,
      myApplication: myApp,
    };
  });
}

export async function createJob(user, input) {
  if (!user.organizationId) {
    throw new AppError('Tài khoản Doanh nghiệp chưa gắn với tổ chức.', 403);
  }

  const school = await prisma.organization.findFirst({
    where: { id: input.schoolId, type: 'SCHOOL', status: 'APPROVED' },
  });
  if (!school) {
    throw new AppError('Nhà trường được chọn không hợp lệ.', 404);
  }

  return prisma.jobPost.create({
    data: {
      title: input.title,
      description: input.description,
      requirements: input.requirements || null,
      benefits: input.benefits || null,
      location: input.location || null,
      salaryRange: input.salaryRange || null,
      jobType: input.jobType || 'INTERNSHIP',
      deadline: parseOptionalDate(input.deadline),
      status: 'PENDING',
      isDemo: false,
      companyId: user.organizationId,
      schoolId: school.id,
      createdById: user.id,
    },
    include: {
      company: { select: { id: true, name: true } },
      school: { select: { id: true, name: true } },
      _count: { select: { applications: true } },
    },
  });
}

export async function updateJob(user, jobId, input) {
  const existing = await prisma.jobPost.findUnique({ where: { id: jobId } });
  if (!existing) {
    throw new AppError('Không tìm thấy tin tuyển dụng.', 404);
  }
  if (existing.companyId !== user.organizationId) {
    throw new AppError('Bạn không có quyền chỉnh sửa tin tuyển dụng này.', 403);
  }
  if (user.isDemo && existing.isDemo) {
    throw new AppError(
      'Tài khoản demo không được phép chỉnh sửa dữ liệu mẫu.',
      403
    );
  }

  if (input.schoolId) {
    const school = await prisma.organization.findFirst({
      where: { id: input.schoolId, type: 'SCHOOL', status: 'APPROVED' },
    });
    if (!school) {
      throw new AppError('Nhà trường được chọn không hợp lệ.', 404);
    }
  }

  // Closing a job sets CLOSED; any content edit on APPROVED/REJECTED/CLOSED resets to PENDING for re-moderation
  const isClosingOnly = input.status === 'CLOSED';
  const nextStatus = isClosingOnly
    ? 'CLOSED'
    : existing.status === 'APPROVED' ||
        existing.status === 'REJECTED' ||
        existing.status === 'CLOSED'
      ? 'PENDING'
      : existing.status;

  return prisma.jobPost.update({
    where: { id: jobId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.schoolId !== undefined ? { schoolId: input.schoolId } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.requirements !== undefined
        ? { requirements: input.requirements || null }
        : {}),
      ...(input.benefits !== undefined
        ? { benefits: input.benefits || null }
        : {}),
      ...(input.location !== undefined
        ? { location: input.location || null }
        : {}),
      ...(input.salaryRange !== undefined
        ? { salaryRange: input.salaryRange || null }
        : {}),
      ...(input.jobType !== undefined ? { jobType: input.jobType } : {}),
      ...(input.deadline !== undefined
        ? { deadline: parseOptionalDate(input.deadline) }
        : {}),
      status: nextStatus,
      ...(nextStatus === 'PENDING'
        ? { rejectionReason: null, reviewedById: null, reviewedAt: null }
        : {}),
    },
    include: {
      company: { select: { id: true, name: true } },
      school: { select: { id: true, name: true } },
      _count: { select: { applications: true } },
    },
  });
}

export async function deleteJob(user, jobId) {
  const existing = await prisma.jobPost.findUnique({
    where: { id: jobId },
    include: { _count: { select: { applications: true } } },
  });
  if (!existing) {
    throw new AppError('Không tìm thấy tin tuyển dụng.', 404);
  }
  if (existing.companyId !== user.organizationId) {
    throw new AppError('Bạn không có quyền xóa tin tuyển dụng này.', 403);
  }
  if (user.isDemo && existing.isDemo) {
    throw new AppError(
      'Tài khoản demo không được phép xóa dữ liệu mẫu.',
      403
    );
  }
  if (existing._count.applications > 0) {
    throw new AppError(
      'Tin tuyển dụng đã có ứng viên, bạn chỉ có thể đóng tin thay vì xóa.',
      400
    );
  }

  await prisma.jobPost.delete({ where: { id: jobId } });
}

export async function reviewJob(user, jobId, { decision, rejectionReason }) {
  const existing = await prisma.jobPost.findUnique({ where: { id: jobId } });
  if (!existing) {
    throw new AppError('Không tìm thấy tin tuyển dụng.', 404);
  }
  if (existing.schoolId !== user.organizationId) {
    throw new AppError(
      'Bạn không có quyền kiểm duyệt tin tuyển dụng của trường khác.',
      403
    );
  }
  if (user.isDemo && existing.isDemo) {
    throw new AppError(
      'Tài khoản demo không được phép thay đổi trạng thái dữ liệu mẫu.',
      403
    );
  }

  const updated = await prisma.jobPost.update({
    where: { id: jobId },
    data: {
      status: decision,
      rejectionReason: decision === 'REJECTED' ? rejectionReason : null,
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
    include: {
      company: { select: { id: true, name: true } },
      school: { select: { id: true, name: true } },
      _count: { select: { applications: true } },
    },
  });

  await createNotification({
    userId: existing.createdById,
    title:
      decision === 'APPROVED'
        ? 'Tin tuyển dụng đã được duyệt'
        : 'Tin tuyển dụng bị từ chối',
    body:
      decision === 'APPROVED'
        ? `Tin "${existing.title}" đã được Khoa phê duyệt.`
        : `Tin "${existing.title}" bị từ chối: ${rejectionReason}`,
    link: '/app/company/jobs',
  });

  return updated;
}

// ==========================================
// CVs (STUDENT)
// ==========================================

export async function listStudentCVs(user) {
  return prisma.cV.findMany({
    where: { studentId: user.id },
    orderBy: { createdAt: 'desc' },
  });
}

export async function uploadStudentCV(user, file, title) {
  if (!file) {
    throw new AppError('Vui lòng chọn tệp CV để tải lên.', 400);
  }

  const { fileUrl, mimeType } = await uploadValidatedFile({
    buffer: file.buffer,
    originalName: file.originalname,
    folder: `cvs/${user.id}`,
  });

  if (
    mimeType === 'image/png' ||
    mimeType === 'image/jpeg'
  ) {
    await deleteStoredFile(fileUrl);
    throw new AppError('CV chỉ chấp nhận định dạng PDF, DOC hoặc DOCX.', 400);
  }

  return prisma.cV.create({
    data: {
      title: (title || file.originalname).trim().slice(0, 160),
      fileUrl,
      fileName: file.originalname,
      mimeType,
      fileSize: file.size,
      studentId: user.id,
    },
  });
}

export async function deleteStudentCV(user, cvId) {
  const cv = await prisma.cV.findFirst({
    where: { id: cvId, studentId: user.id },
  });
  if (!cv) {
    throw new AppError('Không tìm thấy CV.', 404);
  }
  await deleteStoredFile(cv.fileUrl);
  await prisma.cV.delete({ where: { id: cvId } });
}

export async function getCVDownloadInfo(user, cvId) {
  const cv = await prisma.cV.findUnique({
    where: { id: cvId },
    include: {
      applications: {
        select: {
          job: { select: { companyId: true } },
        },
      },
    },
  });

  if (!cv) {
    throw new AppError('Không tìm thấy CV.', 404);
  }

  const isOwner = cv.studentId === user.id;
  const isAppliedCompany =
    user.role === 'COMPANY' &&
    cv.applications.some((app) => app.job.companyId === user.organizationId);

  if (!isOwner && !isAppliedCompany) {
    throw new AppError('Bạn không có quyền tải CV này.', 403);
  }

  const downloadPayload = await getDownloadPayload(cv.fileUrl);
  return { cv, ...downloadPayload };
}

// ==========================================
// APPLICATIONS (STUDENT & COMPANY)
// ==========================================

export async function applyToJob(user, jobId, { cvId, coverLetter }) {
  const job = await prisma.jobPost.findUnique({ where: { id: jobId } });
  if (!job) {
    throw new AppError('Không tìm thấy tin tuyển dụng.', 404);
  }
  if (job.schoolId !== user.organizationId) {
    throw new AppError(
      'Bạn chỉ có thể ứng tuyển tin đã được trường của mình duyệt.',
      403
    );
  }
  if (job.status !== 'APPROVED') {
    throw new AppError(
      'Tin tuyển dụng đã đóng hoặc chưa được Khoa duyệt.',
      400
    );
  }

  let resolvedCvId = null;
  if (cvId) {
    const cv = await prisma.cV.findFirst({
      where: { id: cvId, studentId: user.id },
    });
    if (!cv) {
      throw new AppError('CV được chọn không hợp lệ.', 400);
    }
    resolvedCvId = cv.id;
  }

  const existing = await prisma.application.findUnique({
    where: { jobId_studentId: { jobId, studentId: user.id } },
  });
  if (existing) {
    throw new AppError('Bạn đã ứng tuyển vào vị trí này rồi.', 409);
  }

  const createdApp = await prisma.application.create({
    data: {
      jobId,
      studentId: user.id,
      cvId: resolvedCvId,
      coverLetter: coverLetter || null,
      status: 'SUBMITTED',
    },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          company: { select: { id: true, name: true } },
        },
      },
    },
  });

  await createNotification({
    userId: job.createdById,
    title: 'Có ứng viên mới ứng tuyển',
    body: `${user.fullName} vừa ứng tuyển vào vị trí "${job.title}".`,
    link: '/app/company/jobs',
  });

  return createdApp;
}

export async function listStudentApplications(user) {
  return prisma.application.findMany({
    where: { studentId: user.id },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          location: true,
          jobType: true,
          company: { select: { id: true, name: true } },
        },
      },
      cv: { select: { id: true, title: true, fileName: true } },
      evaluation: { select: { id: true, rating: true, createdAt: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listJobApplications(user, jobId) {
  const job = await prisma.jobPost.findUnique({ where: { id: jobId } });
  if (!job) {
    throw new AppError('Không tìm thấy tin tuyển dụng.', 404);
  }
  if (job.companyId !== user.organizationId) {
    throw new AppError(
      'Bạn không có quyền xem ứng viên của doanh nghiệp khác.',
      403
    );
  }

  return prisma.application.findMany({
    where: { jobId },
    include: {
      student: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          studentCode: true,
          major: true,
          cohort: true,
          skillPassport: {
            select: {
              publicCode: true,
              isPublic: true,
              careerTrack: true,
              skills: true,
              items: {
                where: { verificationStatus: 'VERIFIED' },
                select: { id: true, title: true, type: true },
              },
            },
          },
        },
      },
      cv: { select: { id: true, title: true, fileName: true } },
      evaluation: { select: { id: true, rating: true, createdAt: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateApplicationStatus(
  user,
  applicationId,
  { status, companyNote }
) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { job: { select: { companyId: true } } },
  });

  if (!application) {
    throw new AppError('Không tìm thấy hồ sơ ứng tuyển.', 404);
  }

  if (application.job.companyId !== user.organizationId) {
    throw new AppError(
      'Bạn không có quyền cập nhật ứng viên của doanh nghiệp khác.',
      403
    );
  }

  const updatedApp = await prisma.application.update({
    where: { id: applicationId },
    data: {
      status,
      ...(companyNote !== undefined
        ? { companyNote: companyNote || null }
        : {}),
    },
  });

  await createNotification({
    userId: application.studentId,
    title: 'Cập nhật trạng thái ứng tuyển',
    body: `Hồ sơ của bạn đã chuyển sang trạng thái: ${status}.`,
    link: '/app/student/jobs',
  });

  return updatedApp;
}

export async function withdrawApplication(user, applicationId) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
  });
  if (!application) {
    throw new AppError('Không tìm thấy hồ sơ ứng tuyển.', 404);
  }
  if (application.studentId !== user.id) {
    throw new AppError('Bạn không có quyền rút hồ sơ ứng tuyển này.', 403);
  }
  if (application.status !== 'SUBMITTED') {
    throw new AppError(
      'Chỉ có thể rút đơn khi hồ sơ còn ở trạng thái Mới nộp.',
      400
    );
  }
  await prisma.application.delete({ where: { id: applicationId } });
}
