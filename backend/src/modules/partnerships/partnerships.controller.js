import {
  createPartnershipSchema,
  updatePartnershipSchema,
} from './partnerships.schema.js';
import * as partnershipsService from './partnerships.service.js';

export async function listCompanies(_req, res, next) {
  try {
    const companies = await partnershipsService.listPartnerCompanies();
    return res.json({ success: true, data: { items: companies } });
  } catch (err) {
    next(err);
  }
}

export async function listForCompany(req, res, next) {
  try {
    const items = await partnershipsService.listCompanyPartnerships(req.user);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function list(req, res, next) {
  try {
    const result = await partnershipsService.listPartnerships(
      req.user,
      req.query
    );
    return res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const item = await partnershipsService.getPartnershipById(
      req.user,
      req.params.id
    );
    return res.json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const parsed = createPartnershipSchema.parse(req.body);
    const item = await partnershipsService.createPartnership(req.user, parsed);
    return res.status(201).json({
      success: true,
      message: 'Đã tạo hồ sơ hợp tác mới.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const parsed = updatePartnershipSchema.parse(req.body);
    const item = await partnershipsService.updatePartnership(
      req.user,
      req.params.id,
      parsed
    );
    return res.json({
      success: true,
      message: 'Đã cập nhật hồ sơ hợp tác.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await partnershipsService.deletePartnership(req.user, req.params.id);
    return res.json({
      success: true,
      message: 'Đã xóa hồ sơ hợp tác.',
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadDocument(req, res, next) {
  try {
    const doc = await partnershipsService.addPartnershipDocument(
      req.user,
      req.params.id,
      req.file,
      req.body
    );
    return res.status(201).json({
      success: true,
      message: 'Đã tải lên tài liệu hợp tác.',
      data: { document: doc },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteDocument(req, res, next) {
  try {
    await partnershipsService.deletePartnershipDocument(
      req.user,
      req.params.id,
      req.params.docId
    );
    return res.json({
      success: true,
      message: 'Đã xóa tài liệu.',
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadDocument(req, res, next) {
  try {
    const { doc, localPath, buffer, redirectUrl } =
      await partnershipsService.getDocumentDownloadInfo(
        req.user,
        req.params.id,
        req.params.docId
      );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`
    );

    if (localPath) {
      return res.download(localPath, doc.fileName);
    }
    if (buffer) {
      res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
      return res.send(buffer);
    }

    return res.redirect(redirectUrl || doc.fileUrl);
  } catch (err) {
    next(err);
  }
}
