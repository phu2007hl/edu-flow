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

function getSupabaseConfig() {
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'eduflow-files';
  if (!supabaseUrl || !serviceKey) {
    throw new AppError(
      'Thiếu cấu hình SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.',
      500
    );
  }
  return { supabaseUrl, serviceKey, bucket };
}

function parseSupabaseUri(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('supabase://')) return null;
  const withoutScheme = fileUrl.slice('supabase://'.length);
  const slashIdx = withoutScheme.indexOf('/');
  if (slashIdx <= 0) return null;
  return {
    bucket: withoutScheme.slice(0, slashIdx),
    objectPath: withoutScheme.slice(slashIdx + 1),
  };
}

const supabaseProvider = {
  async upload({ buffer, ext, mimeType, folder = 'general' }) {
    const { supabaseUrl, serviceKey, bucket } = getSupabaseConfig();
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

    // Store private URI (never expose a public URL)
    return { fileUrl: `supabase://${bucket}/${objectPath}` };
  },

  async remove(fileUrl) {
    const parsed = parseSupabaseUri(fileUrl);
    if (!parsed) return;
    const { supabaseUrl, serviceKey } = getSupabaseConfig();
    await fetch(
      `${supabaseUrl}/storage/v1/object/${parsed.bucket}/${parsed.objectPath}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${serviceKey}` },
      }
    ).catch(() => {});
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
  if (providerName === 'supabase') return supabaseProvider;
  if (providerName === 'cloudinary') return cloudinaryProvider;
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
  if (!fileUrl) return;
  if (fileUrl.startsWith('local://')) {
    return localProvider.remove(fileUrl);
  }
  if (fileUrl.startsWith('supabase://')) {
    return supabaseProvider.remove(fileUrl);
  }
}

export async function getDownloadPayload(fileUrl) {
  if (fileUrl.startsWith('local://')) {
    return { localPath: resolveLocalFilePath(fileUrl) };
  }

  if (fileUrl.startsWith('supabase://')) {
    const parsed = parseSupabaseUri(fileUrl);
    if (!parsed) {
      throw new AppError('Đường dẫn tệp lưu trữ không hợp lệ.', 400);
    }
    const { supabaseUrl, serviceKey } = getSupabaseConfig();

    // Generate short-lived signed URL (60s) on the private bucket, then fetch via backend
    const signRes = await fetch(
      `${supabaseUrl}/storage/v1/object/sign/${parsed.bucket}/${parsed.objectPath}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: 60 }),
      }
    );

    if (!signRes.ok) {
      throw new AppError('Không thể tạo liên kết tải tệp từ Supabase.', 502);
    }

    const signData = await signRes.json();
    const signedUrl = signData.signedURL?.startsWith('http')
      ? signData.signedURL
      : `${supabaseUrl}/storage/v1${signData.signedURL}`;

    const fileRes = await fetch(signedUrl);
    if (!fileRes.ok) {
      throw new AppError('Không thể tải tệp từ Supabase Storage.', 502);
    }

    const arrayBuffer = await fileRes.arrayBuffer();
    return { buffer: Buffer.from(arrayBuffer) };
  }

  return { redirectUrl: fileUrl };
}
