import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { AppError } from '../../middlewares/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, '../../../uploads');

function sanitizeFilename(name) {
  const ext = path.extname(name).toLowerCase();
  const base = path
    .basename(name, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 60);
  return `${base || 'file'}${ext}`;
}

const localProvider = {
  async upload({ buffer, originalName, folder = 'general' }) {
    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
    const targetDir = path.join(UPLOADS_ROOT, safeFolder);
    await fs.mkdir(targetDir, { recursive: true });

    const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${sanitizeFilename(originalName)}`;
    const fullPath = path.join(targetDir, uniqueName);
    await fs.writeFile(fullPath, buffer);

    return {
      fileUrl: `local://${safeFolder}/${uniqueName}`,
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

export async function uploadFile(params) {
  return getProvider().upload(params);
}

export async function deleteStoredFile(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('local://')) return;
  return localProvider.remove(fileUrl);
}
