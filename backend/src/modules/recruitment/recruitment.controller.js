import {
  applyJobSchema,
  createJobSchema,
  reviewJobSchema,
  updateApplicationStatusSchema,
  updateJobSchema,
} from './recruitment.schema.js';
import * as service from './recruitment.service.js';

export async function listSchools(_req, res, next) {
  try {
    const items = await service.listApprovedSchools();
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function listJobs(req, res, next) {
  try {
    const items = await service.listJobs(req.user, req.query);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function createJob(req, res, next) {
  try {
    const parsed = createJobSchema.parse(req.body);
    const item = await service.createJob(req.user, parsed);
    return res.status(201).json({
      success: true,
      message: 'Đã đăng tin tuyển dụng. Tin đang chờ Khoa kiểm duyệt.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateJob(req, res, next) {
  try {
    const parsed = updateJobSchema.parse(req.body);
    const item = await service.updateJob(req.user, req.params.id, parsed);
    return res.json({
      success: true,
      message: 'Đã cập nhật tin tuyển dụng.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteJob(req, res, next) {
  try {
    await service.deleteJob(req.user, req.params.id);
    return res.json({ success: true, message: 'Đã xóa tin tuyển dụng.' });
  } catch (err) {
    next(err);
  }
}

export async function reviewJob(req, res, next) {
  try {
    const parsed = reviewJobSchema.parse(req.body);
    const item = await service.reviewJob(req.user, req.params.id, parsed);
    return res.json({
      success: true,
      message:
        parsed.decision === 'APPROVED'
          ? 'Đã duyệt tin tuyển dụng.'
          : 'Đã từ chối tin tuyển dụng.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function listCVs(req, res, next) {
  try {
    const items = await service.listStudentCVs(req.user);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function uploadCV(req, res, next) {
  try {
    const cv = await service.uploadStudentCV(
      req.user,
      req.file,
      req.body.title
    );
    return res.status(201).json({
      success: true,
      message: 'Đã tải lên CV.',
      data: { cv },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteCV(req, res, next) {
  try {
    await service.deleteStudentCV(req.user, req.params.id);
    return res.json({ success: true, message: 'Đã xóa CV.' });
  } catch (err) {
    next(err);
  }
}

export async function downloadCV(req, res, next) {
  try {
    const { cv, localPath, buffer, redirectUrl } =
      await service.getCVDownloadInfo(req.user, req.params.id);

    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(cv.fileName)}`
    );

    if (localPath) {
      return res.download(localPath, cv.fileName);
    }
    if (buffer) {
      res.setHeader('Content-Type', cv.mimeType || 'application/octet-stream');
      return res.send(buffer);
    }

    return res.redirect(redirectUrl || cv.fileUrl);
  } catch (err) {
    next(err);
  }
}

export async function applyJob(req, res, next) {
  try {
    const parsed = applyJobSchema.parse(req.body);
    const application = await service.applyToJob(
      req.user,
      req.params.id,
      parsed
    );
    return res.status(201).json({
      success: true,
      message: 'Đã gửi hồ sơ ứng tuyển.',
      data: { application },
    });
  } catch (err) {
    next(err);
  }
}

export async function listMyApplications(req, res, next) {
  try {
    const items = await service.listStudentApplications(req.user);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function listJobApplications(req, res, next) {
  try {
    const items = await service.listJobApplications(req.user, req.params.id);
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function updateApplicationStatus(req, res, next) {
  try {
    const parsed = updateApplicationStatusSchema.parse(req.body);
    const item = await service.updateApplicationStatus(
      req.user,
      req.params.id,
      parsed
    );
    return res.json({
      success: true,
      message: 'Đã cập nhật trạng thái ứng tuyển.',
      data: { item },
    });
  } catch (err) {
    next(err);
  }
}

export async function withdrawApplication(req, res, next) {
  try {
    await service.withdrawApplication(req.user, req.params.id);
    return res.json({
      success: true,
      message: 'Đã rút đơn ứng tuyển.',
    });
  } catch (err) {
    next(err);
  }
}
