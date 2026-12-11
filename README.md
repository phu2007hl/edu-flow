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

*(Lưu ý: phần hướng dẫn deploy Vercel / Render và `vercel.json` / `render.yaml` sẽ được bổ sung hoàn chỉnh ở Giai đoạn 5).*
