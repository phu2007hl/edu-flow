import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env first, fallback to root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const DEV_ACCESS_FALLBACK = 'dev-only-access-secret-change-in-prod';
const DEV_REFRESH_FALLBACK = 'dev-only-refresh-secret-change-in-prod';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || DEV_ACCESS_FALLBACK,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || DEV_REFRESH_FALLBACK,
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
};

if (env.nodeEnv === 'production') {
  if (
    !process.env.JWT_ACCESS_SECRET ||
    process.env.JWT_ACCESS_SECRET === DEV_ACCESS_FALLBACK ||
    process.env.JWT_ACCESS_SECRET.length < 32
  ) {
    throw new Error(
      'FATAL: JWT_ACCESS_SECRET bắt buộc phải cấu hình (>= 32 ký tự) ở môi trường production.'
    );
  }
  if (
    !process.env.JWT_REFRESH_SECRET ||
    process.env.JWT_REFRESH_SECRET === DEV_REFRESH_FALLBACK ||
    process.env.JWT_REFRESH_SECRET.length < 32
  ) {
    throw new Error(
      'FATAL: JWT_REFRESH_SECRET bắt buộc phải cấu hình (>= 32 ký tự) ở môi trường production.'
    );
  }
}
