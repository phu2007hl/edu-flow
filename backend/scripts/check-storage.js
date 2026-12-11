import crypto from 'node:crypto';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'eduflow-files';

if (!supabaseUrl || !serviceKey) {
  console.error(
    'Thiếu SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong môi trường.'
  );
  console.error(
    'Ví dụ chạy trên PowerShell:\n  $env:SUPABASE_URL="https://xxx.supabase.co"; $env:SUPABASE_SERVICE_ROLE_KEY="sb_secret_..."; node scripts/check-storage.js'
  );
  process.exit(1);
}

const objectPath = `_healthcheck/${crypto.randomUUID()}.pdf`;
const samplePayload = Buffer.from(
  `%PDF-1.4\n% EduFlow Storage Check ${new Date().toISOString()}\n%%EOF`
);

async function main() {
  console.log(`1. Upload file thử lên bucket "${bucket}" (${objectPath})...`);
  const uploadRes = await fetch(
    `${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`,
    {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        'Content-Type': 'application/pdf',
        'x-upsert': 'false',
      },
      body: samplePayload,
    }
  );
  if (!uploadRes.ok) {
    throw new Error(`Upload thất bại (${uploadRes.status}): ${await uploadRes.text()}`);
  }
  console.log('   -> Upload thành công.');

  console.log('2. Tạo signed URL ngắn hạn (60 giây)...');
  const signRes = await fetch(
    `${supabaseUrl}/storage/v1/object/sign/${bucket}/${objectPath}`,
    {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn: 60 }),
    }
  );
  if (!signRes.ok) {
    throw new Error(`Tạo signed URL thất bại (${signRes.status}): ${await signRes.text()}`);
  }
  const signData = await signRes.json();
  const signedUrl = signData.signedURL?.startsWith('http')
    ? signData.signedURL
    : `${supabaseUrl}/storage/v1${signData.signedURL}`;
  console.log('   -> Tạo signed URL thành công.');

  console.log('3. Tải file về từ signed URL và so sánh nội dung...');
  const dlRes = await fetch(signedUrl);
  if (!dlRes.ok) {
    throw new Error(`Tải file thất bại (${dlRes.status})`);
  }
  const downloaded = Buffer.from(await dlRes.arrayBuffer());
  if (!downloaded.equals(samplePayload)) {
    throw new Error('Nội dung tải về không khớp với file đã upload!');
  }
  console.log('   -> Nội dung khớp 100%.');

  console.log('4. Xóa file thử khỏi bucket...');
  const delRes = await fetch(
    `${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`,
    {
      method: 'DELETE',
      headers: { apikey: serviceKey },
    }
  );
  if (!delRes.ok) {
    throw new Error(`Xóa file thất bại (${delRes.status}): ${await delRes.text()}`);
  }
  console.log('   -> Đã xóa file thử. Kiểm tra Supabase Storage hoàn tất!');
}

main().catch((err) => {
  console.error('Lỗi kiểm tra Supabase Storage:', err.message);
  process.exit(1);
});
