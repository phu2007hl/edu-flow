import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/errorHandler.js';
import {
  deleteStoredFile,
  getDownloadPayload,
  uploadValidatedFile,
} from '../../services/storage/storageService.js';

const EXPIRING_WARNING_DAYS = 30;

function parseOptionalDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError('Định dạng ngày không hợp lệ.', 400);
  }
  return date;
}

function enrichPartnership(partnership) {
  let daysRemaining = null;
  let isExpiringSoon = false;

  if (partnership.expiresAt) {
    const msPerDay = 24 * 60 * 60 * 1000;
    daysRemaining = Math.ceil(
      (new Date(partnership.expiresAt).getTime() - Date.now()) / msPerDay
    );
    isExpiringSoon =
      daysRemaining >= 0 &&
      daysRemaining <= EXPIRING_WARNING_DAYS &&
      partnership.status !== 'TERMINATED' &&
      partnership.status !== 'EXPIRED';
  }

  return {
    ...partnership,
    partnerDisplayName:
      partnership.company?.name || partnership.companyName || 'Chưa xác định',
    daysRemaining,
    isExpiringSoon,
  };
}

function assertSchoolOrg(user) {
  if (!user.organizationId) {
    throw new AppError(
      'Tài khoản Nhà trường chưa được gắn với đơn vị tổ chức.',
      403
    );
  }
}

export async function listPartnerCompanies() {
  return prisma.organization.findMany({
    where: {
      type: 'COMPANY',
      status: 'APPROVED',
    },
    select: {
      id: true,
      name: true,
      industry: true,
      address: true,
      isDemo: true,
    },
    orderBy: { name: 'asc' },
  });
}

export async function listPartnerships(user, query = {}) {
  assertSchoolOrg(user);

  const { q = '', status = '', expiringSoon = '' } = query;
  const trimmedQ = q.trim();

  const where = {
    schoolId: user.organizationId,
    ...(status ? { status } : {}),
    ...(trimmedQ
      ? {
          OR: [
            { title: { contains: trimmedQ, mode: 'insensitive' } },
            { code: { contains: trimmedQ, mode: 'insensitive' } },
            { companyName: { contains: trimmedQ, mode: 'insensitive' } },
            {
              company: {
                name: { contains: trimmedQ, mode: 'insensitive' },
              },
            },
          ],
        }
      : {}),
  };

  const rows = await prisma.partnership.findMany({
    where,
    include: {
      company: {
        select: { id: true, name: true, industry: true, address: true },
      },
      documents: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          type: true,
          fileName: true,
          mimeType: true,
          fileSize: true,
          createdAt: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  let enriched = rows.map(enrichPartnership);
  if (expiringSoon === 'true') {
    enriched = enriched.filter((p) => p.isExpiringSoon);
  }

  const allForSummary = await prisma.partnership.findMany({
    where: { schoolId: user.organizationId },
    select: { id: true, status: true, expiresAt: true },
  });
  const enrichedSummary = allForSummary.map(enrichPartnership);

  return {
    items: enriched,
    summary: {
      total: enrichedSummary.length,
      active: enrichedSummary.filter((p) => p.status === 'ACTIVE').length,
      expiringSoonCount: enrichedSummary.filter((p) => p.isExpiringSoon).length,
      expired: enrichedSummary.filter((p) => p.status === 'EXPIRED').length,
    },
  };
}

export async function listCompanyPartnerships(user) {
  if (!user.organizationId) {
    throw new AppError(
      'Tài khoản Doanh nghiệp chưa được gắn với đơn vị tổ chức.',
      403
    );
  }

  const rows = await prisma.partnership.findMany({
    where: { companyId: user.organizationId },
    include: {
      school: {
        select: { id: true, name: true, address: true },
      },
      company: {
        select: { id: true, name: true },
      },
      documents: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          type: true,
          fileName: true,
          mimeType: true,
          fileSize: true,
          createdAt: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return rows.map(enrichPartnership);
}

export async function getPartnershipById(user, id) {
  assertSchoolOrg(user);

  const partnership = await prisma.partnership.findFirst({
    where: { id, schoolId: user.organizationId },
    include: {
      company: {
        select: { id: true, name: true, industry: true, address: true },
      },
      documents: {
        orderBy: { createdAt: 'desc' },
      },
      meetings: {
        orderBy: { scheduledAt: 'desc' },
        select: {
          id: true,
          title: true,
          provider: true,
          meetingUrl: true,
          scheduledAt: true,
          durationMin: true,
          notes: true,
          minutesFileName: true,
        },
      },
    },
  });

  if (!partnership) {
    throw new AppError('Không tìm thấy hồ sơ hợp tác.', 404);
  }

  return enrichPartnership(partnership);
}

export async function createPartnership(user, input) {
  assertSchoolOrg(user);

  const resolvedCompanyId = input.companyId?.trim() || null;
  const resolvedCompanyName = resolvedCompanyId
    ? null
    : input.companyName?.trim() || null;

  if (resolvedCompanyId) {
    const company = await prisma.organization.findFirst({
      where: { id: resolvedCompanyId, type: 'COMPANY' },
    });
    if (!company) {
      throw new AppError('Doanh nghiệp đối tác không tồn tại.', 404);
    }
  }

  const created = await prisma.partnership.create({
    data: {
      title: input.title,
      code: input.code,
      status: input.status || 'ACTIVE',
      signedAt: parseOptionalDate(input.signedAt),
      expiresAt: parseOptionalDate(input.expiresAt),
      scope: input.scope || null,
      contactName: input.contactName || null,
      contactEmail: input.contactEmail || null,
      notes: input.notes || null,
      isDemo: false,
      schoolId: user.organizationId,
      companyId: resolvedCompanyId,
      companyName: resolvedCompanyName,
    },
    include: {
      company: {
        select: { id: true, name: true, industry: true, address: true },
      },
      documents: true,
    },
  });

  return enrichPartnership(created);
}

export async function updatePartnership(user, id, input) {
  assertSchoolOrg(user);

  const existing = await prisma.partnership.findFirst({
    where: { id, schoolId: user.organizationId },
  });
  if (!existing) {
    throw new AppError('Không tìm thấy hồ sơ hợp tác.', 404);
  }

  if (user.isDemo && existing.isDemo) {
    throw new AppError(
      'Tài khoản demo không được phép chỉnh sửa dữ liệu mẫu.',
      403
    );
  }

  let companyUpdate = {};
  if (input.companyId !== undefined || input.companyName !== undefined) {
    const resolvedCompanyId = input.companyId?.trim() || null;
    if (resolvedCompanyId) {
      const company = await prisma.organization.findFirst({
        where: { id: resolvedCompanyId, type: 'COMPANY' },
      });
      if (!company) {
        throw new AppError('Doanh nghiệp đối tác không tồn tại.', 404);
      }
      companyUpdate = { companyId: resolvedCompanyId, companyName: null };
    } else if (input.companyName?.trim()) {
      companyUpdate = {
        companyId: null,
        companyName: input.companyName.trim(),
      };
    }
  }

  const updated = await prisma.partnership.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.signedAt !== undefined
        ? { signedAt: parseOptionalDate(input.signedAt) }
        : {}),
      ...(input.expiresAt !== undefined
        ? { expiresAt: parseOptionalDate(input.expiresAt) }
        : {}),
      ...(input.scope !== undefined ? { scope: input.scope || null } : {}),
      ...(input.contactName !== undefined
        ? { contactName: input.contactName || null }
        : {}),
      ...(input.contactEmail !== undefined
        ? { contactEmail: input.contactEmail || null }
        : {}),
      ...(input.notes !== undefined ? { notes: input.notes || null } : {}),
      ...companyUpdate,
    },
    include: {
      company: {
        select: { id: true, name: true, industry: true, address: true },
      },
      documents: {
        orderBy: { createdAt: 'desc' },
      },
      meetings: {
        orderBy: { scheduledAt: 'desc' },
        select: {
          id: true,
          title: true,
          provider: true,
          meetingUrl: true,
          scheduledAt: true,
          durationMin: true,
          notes: true,
          minutesFileName: true,
        },
      },
    },
  });

  return enrichPartnership(updated);
}

export async function deletePartnership(user, id) {
  assertSchoolOrg(user);

  const existing = await prisma.partnership.findFirst({
    where: { id, schoolId: user.organizationId },
    include: { documents: true },
  });
  if (!existing) {
    throw new AppError('Không tìm thấy hồ sơ hợp tác.', 404);
  }

  if (user.isDemo && existing.isDemo) {
    throw new AppError(
      'Tài khoản demo không được phép xóa dữ liệu mẫu.',
      403
    );
  }

  for (const doc of existing.documents) {
    await deleteStoredFile(doc.fileUrl);
  }

  await prisma.partnership.delete({ where: { id } });
}

export async function addPartnershipDocument(user, partnershipId, file, body) {
  assertSchoolOrg(user);

  if (!file) {
    throw new AppError('Vui lòng chọn tệp tài liệu để tải lên.', 400);
  }

  const partnership = await prisma.partnership.findFirst({
    where: { id: partnershipId, schoolId: user.organizationId },
  });
  if (!partnership) {
    throw new AppError('Không tìm thấy hồ sơ hợp tác.', 404);
  }

  if (user.isDemo && partnership.isDemo) {
    throw new AppError(
      'Tài khoản demo không được phép chỉnh sửa dữ liệu mẫu.',
      403
    );
  }

  const allowedTypes = ['MOU', 'MOA', 'CONTRACT', 'APPENDIX', 'OTHER'];
  const docType = allowedTypes.includes(body.type) ? body.type : 'MOU';

  const { fileUrl, mimeType } = await uploadValidatedFile({
    buffer: file.buffer,
    originalName: file.originalname,
    folder: `partnerships/${partnershipId}`,
  });

  const doc = await prisma.document.create({
    data: {
      title: (body.title || file.originalname).trim().slice(0, 200),
      type: docType,
      fileUrl,
      fileName: file.originalname,
      mimeType,
      fileSize: file.size,
      partnershipId,
      uploadedById: user.id,
    },
  });

  return doc;
}

export async function deletePartnershipDocument(user, partnershipId, docId) {
  assertSchoolOrg(user);

  const doc = await prisma.document.findFirst({
    where: {
      id: docId,
      partnershipId,
      partnership: { schoolId: user.organizationId },
    },
    include: {
      partnership: { select: { isDemo: true } },
    },
  });

  if (!doc) {
    throw new AppError('Không tìm thấy tài liệu.', 404);
  }

  if (user.isDemo && doc.partnership.isDemo) {
    throw new AppError(
      'Tài khoản demo không được phép xóa dữ liệu mẫu.',
      403
    );
  }

  await deleteStoredFile(doc.fileUrl);
  await prisma.document.delete({ where: { id: docId } });
}

export async function getDocumentDownloadInfo(user, partnershipId, docId) {
  if (!user.organizationId) {
    throw new AppError('Tài khoản chưa gắn với tổ chức.', 403);
  }

  const doc = await prisma.document.findFirst({
    where: {
      id: docId,
      partnershipId,
      partnership:
        user.role === 'COMPANY'
          ? { companyId: user.organizationId }
          : { schoolId: user.organizationId },
    },
  });

  if (!doc) {
    throw new AppError('Không tìm thấy tài liệu.', 404);
  }

  const downloadPayload = await getDownloadPayload(doc.fileUrl);
  return { doc, ...downloadPayload };
}
