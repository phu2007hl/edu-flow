import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { fileTypeFromBuffer } from 'file-type';
import { AppError } from '../../middlewares/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, '../../../uploads');

const ALLOWED_DETECTED_EXTS = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    'docx',
};

export async function validateFileContent(buffer, originalName = '') {
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected) {
    throw new AppError(
      'Không thể xác định định dạng tệp. Chỉ chấp nhận PDF, DOC/DOCX, PNG hoặc JPG.',
      400
    );
  }

  const lowerName = originalName.toLowerCase();

  if (ALLOWED_DETECTED_EXTS[detected.mime]) {
    return {
      mimeType: detected.mime,
      ext: ALLOWED_DETECTED_EXTS[detected.mime],
    };
  }

  if (detected.mime === 'application/zip' && lowerName.endsWith('.docx')) {
    return {
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ext: 'docx',
    };
  }

  if (detected.mime === 'application/x-cfb' && lowerName.endsWith('.doc')) {
    return {
      mimeType: 'application/msword',
      ext: 'doc',
    };
  }

  throw new AppError(
    'Nội dung tệp không hợp lệ. Chỉ chấp nhận PDF, DOC/DOCX, PNG hoặc JPG.',
    400
  );
}

const localProvider = {
  async upload({ buffer, ext, folder = 'general' }) {
    const safeFolder = folder.replace(/[^a-zA-Z0-9_/-]/g, '');
    const targetDir = path.join(UPLOADS_ROOT, safeFolder);
    await fs.mkdir(targetDir, { recursive: true });

    const randomName = `${crypto.randomUUID()}.${ext}`;
    const fullPath = path.join(targetDir, randomName);
    await fs.writeFile(fullPath, buffer);

    return {
      fileUrl: `local://${safeFolder}/${randomName}`,
    };
  },

  async remove(fileUrl) {
    const resolved = resolveLocalFilePath(fileUrl);
    if (!resolved) return;
    await fs.unlink(resolved).catch(() => {});
  },
};

const cloudinaryProvider = {
  async upload({ buffer, ext, mimeType, folder = 'general' }) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      throw new AppError(
        'Thiếu cấu hình CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET.',
        500
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const cleanFolder = `eduflow/${folder.replace(/[^a-zA-Z0-9_/-]/g, '')}`;
    const publicId = crypto.randomUUID();
    const paramsToSign = `folder=${cleanFolder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto
      .createHash('sha1')
      .update(paramsToSign)
      .digest('hex');

    const form = new FormData();
    form.append(
      'file',
      new Blob([buffer], { type: mimeType }),
      `${publicId}.${ext}`
    );
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('folder', cleanFolder);
    form.append('public_id', publicId);
    form.append('signature', signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
      { method: 'POST', body: form }
    );
    const data = await res.json();
    if (!res.ok || !data.secure_url) {
      throw new AppError(
        data?.error?.message || 'Không thể tải tệp lên Cloudinary.',
        502
      );
    }

    return { fileUrl: data.secure_url };
  },

  async remove() {
    // Optional cleanup; retained safely on external storage
  },
};

const supabaseProvider = {
  async upload({ buffer, ext, mimeType, folder = 'general' }) {
    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'eduflow-files';
    if (!supabaseUrl || !serviceKey) {
      throw new AppError(
        'Thiếu cấu hình SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.',
        500
      );
    }

    const safeFolder = folder.replace(/[^a-zA-Z0-9_/-]/g, '');
    const objectPath = `${safeFolder}/${crypto.randomUUID()}.${ext}`;
    const res = await fetch(
      `${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': mimeType,
          'x-upsert': 'false',
        },
        body: buffer,
      }
    );

    if (!res.ok) {
      const errBody = await res.text();
      throw new AppError(
        `Không thể tải tệp lên Supabase Storage: ${errBody}`,
        502
      );
    }

    return { fileUrl: `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}` };
  },

  async remove() {
    // Optional cleanup
  },
};

export function resolveLocalFilePath(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('local://')) return null;
  const relPath = fileUrl.slice('local://'.length);
  const fullPath = path.resolve(UPLOADS_ROOT, relPath);
  if (!fullPath.startsWith(UPLOADS_ROOT)) {
    return null;
  }
  return fullPath;
}

function getProvider() {
  const providerName = (process.env.STORAGE_PROVIDER || 'local').toLowerCase();
  if (providerName === 'cloudinary') return cloudinaryProvider;
  if (providerName === 'supabase') return supabaseProvider;
  return localProvider;
}

export async function uploadValidatedFile({ buffer, originalName, folder }) {
  const { mimeType, ext } = await validateFileContent(buffer, originalName);
  const { fileUrl } = await getProvider().upload({
    buffer,
    ext,
    mimeType,
    folder,
  });
  return { fileUrl, mimeType };
}

export async function deleteStoredFile(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('local://')) return;
  return localProvider.remove(fileUrl);
}
