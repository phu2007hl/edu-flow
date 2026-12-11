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

## Hướng dẫn Deploy thử nghiệm (Vercel + Render + Cloudinary/Supabase)

### 1. Backend & PostgreSQL trên Render (`render.yaml`)
1. Đăng nhập [Render](https://render.com), chọn **New → Blueprint** và kết nối repository này (Render sẽ tự đọc file `render.yaml`).
2. Nhập biến `FRONTEND_URL` là domain Vercel của bạn (ví dụ `https://eduflow-web.vercel.app`, không có dấu `/` ở cuối).
3. Cấu hình lưu trữ file ngoài:
   - Nếu dùng **Cloudinary**: đặt `STORAGE_PROVIDER=cloudinary` và điền `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
   - Nếu dùng **Supabase Storage**: đặt `STORAGE_PROVIDER=supabase` và điền `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`.
4. Sau khi deploy xong lần đầu, mở Shell của service `eduflow-api` trên Render và chạy `npm run prisma:seed` để nạp các tài khoản demo `(Mẫu)`.

> **Lưu ý gói miễn phí Render:** Web service gói Free sẽ tự ngủ sau ~15 phút không có truy cập (request đầu tiên sau khi ngủ mất ~30–50 giây để khởi động lại), và PostgreSQL gói Free có thời hạn sử dụng theo chính sách của Render.

### 2. Frontend trên Vercel (`frontend/vercel.json`)
1. Đăng nhập [Vercel](https://vercel.com), chọn **Add New → Project** và trỏ **Root Directory** về `frontend`.
2. Thêm biến môi trường `VITE_API_URL` trỏ tới backend Render (ví dụ `https://eduflow-api.onrender.com/api`).
3. File `frontend/vercel.json` đã cấu hình rewrite mọi đường dẫn về `/index.html` cho React Router.
4. **Kiểm tra Refresh Token Cookie giữa 2 domain:** Backend đặt `httpOnly`, `Secure`, `SameSite=None` trong `NODE_ENV=production` và bật `trust proxy` cho Render; `FRONTEND_URL` phải khớp chính xác origin `https://...vercel.app` để trình duyệt gửi cookie qua CORS.
