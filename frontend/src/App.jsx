import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { PublicLayout } from './layouts/PublicLayout';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/landing/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { RoleDashboardPlaceholder } from './pages/app/RoleDashboardPlaceholder';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Landing */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
          </Route>

          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* SCHOOL */}
          <Route element={<ProtectedRoute allowedRoles={['SCHOOL']} />}>
            <Route path="/app/school" element={<AppLayout />}>
              <Route
                index
                element={
                  <RoleDashboardPlaceholder
                    title="Không gian Nhà trường / Khoa"
                    subtitle="Quản lý đối tác MOU/MOA, kiểm duyệt tin tuyển dụng, sự kiện và xác thực Skill Passport."
                  />
                }
              />
              <Route
                path="partnerships"
                element={
                  <RoleDashboardPlaceholder
                    title="Hồ sơ hợp tác (MOU/MOA)"
                    subtitle="Theo dõi thỏa thuận hợp tác và cảnh báo gia hạn."
                    moduleName="Hồ sơ hợp tác (MOU/MOA)"
                  />
                }
              />
              <Route
                path="jobs"
                element={
                  <RoleDashboardPlaceholder
                    title="Kiểm duyệt tuyển dụng"
                    subtitle="Duyệt hoặc từ chối tin thực tập từ doanh nghiệp."
                    moduleName="Kiểm duyệt tuyển dụng"
                  />
                }
              />
              <Route
                path="events"
                element={
                  <RoleDashboardPlaceholder
                    title="Sự kiện & Điểm danh QR"
                    subtitle="Tổ chức hội thảo và quản lý lượt tham gia."
                    moduleName="Sự kiện & Điểm danh QR"
                  />
                }
              />
              <Route
                path="passports"
                element={
                  <RoleDashboardPlaceholder
                    title="Xác thực Skill Passport"
                    subtitle="Xác minh minh chứng năng lực của sinh viên."
                    moduleName="Xác thực Skill Passport"
                  />
                }
              />
              <Route
                path="messages"
                element={
                  <RoleDashboardPlaceholder
                    title="Nhắn tin & Phòng họp"
                    subtitle="Trao đổi trực tuyến với doanh nghiệp đối tác."
                    moduleName="Nhắn tin & Phòng họp"
                  />
                }
              />
              <Route
                path="reports"
                element={
                  <RoleDashboardPlaceholder
                    title="Báo cáo thống kê"
                    subtitle="Tổng hợp số liệu hợp tác, tuyển dụng và xuất CSV."
                    moduleName="Báo cáo thống kê"
                  />
                }
              />
            </Route>
          </Route>

          {/* COMPANY */}
          <Route element={<ProtectedRoute allowedRoles={['COMPANY']} />}>
            <Route path="/app/company" element={<AppLayout />}>
              <Route
                index
                element={
                  <RoleDashboardPlaceholder
                    title="Không gian Doanh nghiệp"
                    subtitle="Đăng tin thực tập, xem hồ sơ ứng viên và phối hợp sự kiện cùng Nhà trường."
                  />
                }
              />
              <Route
                path="profile"
                element={
                  <RoleDashboardPlaceholder
                    title="Hồ sơ doanh nghiệp"
                    subtitle="Cập nhật thông tin giới thiệu và lĩnh vực hoạt động."
                    moduleName="Hồ sơ doanh nghiệp"
                  />
                }
              />
              <Route
                path="jobs"
                element={
                  <RoleDashboardPlaceholder
                    title="Tin tuyển dụng & Ứng viên"
                    subtitle="Quản lý tin tuyển dụng và đánh giá sau thực tập."
                    moduleName="Tin tuyển dụng & Ứng viên"
                  />
                }
              />
              <Route
                path="events"
                element={
                  <RoleDashboardPlaceholder
                    title="Đề xuất sự kiện / Workshop"
                    subtitle="Phối hợp tổ chức hội thảo hướng nghiệp cùng Khoa."
                    moduleName="Đề xuất sự kiện"
                  />
                }
              />
              <Route
                path="messages"
                element={
                  <RoleDashboardPlaceholder
                    title="Nhắn tin & Phòng họp"
                    subtitle="Kết nối trực tiếp với phụ trách hợp tác Nhà trường."
                    moduleName="Nhắn tin & Phòng họp"
                  />
                }
              />
            </Route>
          </Route>

          {/* STUDENT */}
          <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
            <Route path="/app/student" element={<AppLayout />}>
              <Route
                index
                element={
                  <RoleDashboardPlaceholder
                    title="Không gian Sinh viên"
                    subtitle="Xây dựng Skill Passport, ứng tuyển thực tập và tham gia sự kiện."
                  />
                }
              />
              <Route
                path="passport"
                element={
                  <RoleDashboardPlaceholder
                    title="Skill Passport"
                    subtitle="Quản lý dự án, chứng chỉ, hoạt động và chia sẻ mã QR."
                    moduleName="Skill Passport"
                  />
                }
              />
              <Route
                path="jobs"
                element={
                  <RoleDashboardPlaceholder
                    title="Cơ hội thực tập & Việc làm"
                    subtitle="Tìm kiếm và theo dõi trạng thái hồ sơ ứng tuyển."
                    moduleName="Cơ hội thực tập"
                  />
                }
              />
              <Route
                path="events"
                element={
                  <RoleDashboardPlaceholder
                    title="Sự kiện & Workshop"
                    subtitle="Đăng ký tham gia hội thảo và điểm danh QR."
                    moduleName="Sự kiện & Workshop"
                  />
                }
              />
            </Route>
          </Route>

          {/* ADMIN */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/app/admin" element={<AppLayout />}>
              <Route
                index
                element={
                  <RoleDashboardPlaceholder
                    title="Quản trị hệ thống EduFlow"
                    subtitle="Quản lý tài khoản, phân quyền và phê duyệt tổ chức."
                  />
                }
              />
              <Route
                path="users"
                element={
                  <RoleDashboardPlaceholder
                    title="Quản lý tài khoản"
                    subtitle="Khóa/mở khóa và phân quyền người dùng."
                    moduleName="Quản lý tài khoản"
                  />
                }
              />
              <Route
                path="approvals"
                element={
                  <RoleDashboardPlaceholder
                    title="Duyệt Nhà trường & Doanh nghiệp"
                    subtitle="Xác minh hồ sơ tổ chức mới đăng ký."
                    moduleName="Duyệt tổ chức"
                  />
                }
              />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
