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

  // DOCX is a ZIP container; older/certain ZIP variants report application/zip
  if (detected.mime === 'application/zip' && lowerName.endsWith('.docx')) {
    return {
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ext: 'docx',
    };
  }

  // Legacy .doc uses Compound File Binary (application/x-cfb)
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
    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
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
  if (providerName === 'local') {
    return localProvider;
  }
  if (providerName === 'cloudinary' || providerName === 'supabase') {
    throw new AppError(
      `Storage provider "${providerName}" chưa được cấu hình SDK trong môi trường hiện tại. Dùng STORAGE_PROVIDER=local cho dev.`,
      501
    );
  }
  return localProvider;
}

export async function uploadValidatedFile({ buffer, originalName, folder }) {
  const { mimeType, ext } = await validateFileContent(buffer, originalName);
  const { fileUrl } = await getProvider().upload({ buffer, ext, folder });
  return { fileUrl, mimeType };
}

export async function deleteStoredFile(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('local://')) return;
  return localProvider.remove(fileUrl);
}
