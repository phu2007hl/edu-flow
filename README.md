# EduFlow

**EduFlow** là nền tảng kết nối số B2B2C giữa **Nhà trường – Doanh nghiệp – Sinh viên**.

> *"EduFlow – Một nền tảng, kết nối toàn diện nhà trường, doanh nghiệp và sinh viên."*

## Cấu trúc thư mục

- `prototype/index.html` – Bản prototype tham chiếu (giữ nguyên, không sửa).
- `frontend/` – Ứng dụng React + Vite + Tailwind CSS + React Router + Lucide Icons.
- `backend/` – API Node.js + Express + Prisma ORM + PostgreSQL + JWT + Zod.
- `docker-compose.yml` – PostgreSQL 16 cho môi trường local.

---

## Hướng dẫn chạy Local

### 1. Yêu cầu môi trường
- Node.js >= 20
- Docker Desktop (hoặc PostgreSQL 16 đang chạy)

### 2. Khởi động PostgreSQL & cấu hình biến môi trường

```powershell
# 1. Khởi động PostgreSQL bằng Docker Compose
docker compose up -d

# 2. Tạo file .env cho backend từ mẫu
Copy-Item .env.example backend\.env
```

### 3. Cài đặt dependencies, chạy Migration và Seed dữ liệu mẫu

```powershell
# Cài đặt backend & frontend
cd backend
npm install
npx prisma migrate dev --name init
npm run prisma:seed

cd ..\frontend
npm install
cd ..
```

### 4. Chạy cả Backend và Frontend cùng lúc

Từ thư mục gốc `edu-flow/`:

```powershell
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000` (health check: `GET /api/health`)

> **Lưu ý cho macOS:** Cổng `5000` thường bị dịch vụ AirPlay Receiver chiếm sẵn. Nếu gặp lỗi `EADDRINUSE`, hãy đổi `PORT=5001` trong `backend/.env` và thêm `VITE_API_PROXY=http://localhost:5001` trong `frontend/.env` (hoặc tắt AirPlay Receiver trong System Settings).

Hoặc bạn có thể chạy riêng từng phần ở 2 terminal:
- `npm run dev:backend`
- `npm run dev:frontend`

### 5. Chạy kiểm thử (Test)

Backend sử dụng database tách biệt `eduflow_test` qua biến `DATABASE_URL_TEST`:

```powershell
# Tạo database test (chỉ cần làm 1 lần)
docker exec -i eduflow-postgres psql -U eduflow -d postgres -c "CREATE DATABASE eduflow_test;"

# Chạy bộ test tích hợp
npm test
```

### 6. Tài khoản Demo sau khi Seed

Mật khẩu chung cho các tài khoản demo trong `prisma/seed.js`: `EduFlow@2026`

- **ADMIN:** `admin@eduflow.vn`
- **SCHOOL:** `school.demo@eduflow.vn`
- **COMPANY:** `company.demo@eduflow.vn`
- **STUDENT:** `student.demo@eduflow.vn`

Để khôi phục dữ liệu demo về trạng thái seed ban đầu (xóa các bản ghi tạo thêm trong lúc dùng thử):

```powershell
npm run demo:reset
```

## Hướng dẫn Deploy thử nghiệm (Vercel + Render + Supabase Storage)

### 1. Tạo Bucket riêng tư trên Supabase Storage
1. Tạo project trên [Supabase](https://supabase.com) → vào **Storage** → tạo bucket tên `eduflow-files` và **không bật** Public bucket (giữ ở chế độ **Private**).
2. Lấy `Project URL` (`SUPABASE_URL`) và `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`) trong **Project Settings → API**.
3. Mọi tệp tải lên được lưu dạng URI nội bộ (`supabase://...`) và chỉ tải xuống được qua backend sau khi kiểm tra quyền (backend tạo signed URL ngắn hạn 60 giây và trả tệp kèm `Content-Disposition: attachment`).

### 2. Backend & PostgreSQL trên Render (`render.yaml`)
1. Đăng nhập [Render](https://render.com), chọn **New → Blueprint** và kết nối repository này (Render tự đọc `render.yaml`, build command đã chạy sẵn `npx prisma migrate deploy`).
2. Trong phần **Environment** của `eduflow-api`, điền `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` và `FRONTEND_URL` (domain Vercel của bạn, vd `https://eduflow-web.vercel.app`, không có `/` ở cuối).
3. **Chạy seed từ máy local bằng External Database URL** (hữu ích khi gói Free không có Shell):
   - Vào Render → `eduflow-db` → **Connect → External Connection** để copy `External Database URL`.
   - Tại máy local, chạy:
     ```powershell
     cd backend
     $env:DATABASE_URL="postgresql://<external-url-tu-render>"
     npm run prisma:seed
     ```

> **Lưu ý gói miễn phí Render:** Web service gói Free sẽ tự ngủ sau ~15 phút không có truy cập (request đầu tiên sau khi ngủ mất ~30–50 giây để khởi động lại), và PostgreSQL gói Free có thời hạn sử dụng theo chính sách của Render.

### 3. Frontend trên Vercel (`frontend/vercel.json`)
1. Mở [frontend/vercel.json](frontend/vercel.json) và đảm bảo dòng `destination` trong rule `/api/:path*` trỏ đúng URL backend Render của bạn (hiện tại là `https://eduflow-api-3jp1.onrender.com/api/:path*`).
2. Đăng nhập [Vercel](https://vercel.com), chọn **Add New → Project**, đặt **Root Directory** là `frontend`.
3. Đặt biến môi trường `VITE_API_URL=/api` (hoặc để mặc định `/api`) rồi bấm **Deploy**.
4. **Cơ chế Cookie Refresh cùng origin (`SameSite=Lax`):** Vì mọi request `/api/*` đều đi qua proxy rewrite của Vercel trên cùng domain frontend, trình duyệt coi refresh token cookie là first-party (`httpOnly`, `Secure`, `SameSite=Lax`), không bị chặn bởi chính sách third-party cookie.
