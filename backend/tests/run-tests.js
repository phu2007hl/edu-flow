import { execSync } from 'node:child_process';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.resolve(backendDir, '.env') });

const testDbUrl = process.env.DATABASE_URL_TEST;
if (!testDbUrl) {
  console.error(
    'Thiếu biến môi trường DATABASE_URL_TEST. Không thể chạy test trên database dev.'
  );
  process.exit(1);
}

const testEnv = {
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: testDbUrl,
};

console.log('Đang chuẩn bị database test (eduflow_test)...');
execSync('npx prisma migrate deploy', {
  cwd: backendDir,
  env: testEnv,
  stdio: 'inherit',
});

execSync('node prisma/seed.js', {
  cwd: backendDir,
  env: testEnv,
  stdio: 'inherit',
});

execSync(
  'node --test tests/auth.test.js tests/landing.test.js tests/partnerships.test.js tests/recruitment.test.js tests/events.test.js tests/passport.test.js tests/stage4.test.js tests/messaging_meetings.test.js',
  {
  cwd: backendDir,
  env: testEnv,
  stdio: 'inherit',
});
