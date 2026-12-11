import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/landing/LandingPage';

const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const PublicPassportPage = lazy(() =>
  import('./pages/passport/PublicPassportPage').then((m) => ({
    default: m.PublicPassportPage,
  }))
);
const RoleOverviewPage = lazy(() =>
  import('./pages/app/RoleOverviewPage').then((m) => ({
    default: m.RoleOverviewPage,
  }))
);
const SchoolPartnershipsPage = lazy(() =>
  import('./pages/app/school/SchoolPartnershipsPage').then((m) => ({
    default: m.SchoolPartnershipsPage,
  }))
);
const SchoolJobsModerationPage = lazy(() =>
  import('./pages/app/school/SchoolJobsModerationPage').then((m) => ({
    default: m.SchoolJobsModerationPage,
  }))
);
const SchoolEventsPage = lazy(() =>
  import('./pages/app/school/SchoolEventsPage').then((m) => ({
    default: m.SchoolEventsPage,
  }))
);
const SchoolStudentsVerifyPage = lazy(() =>
  import('./pages/app/school/SchoolStudentsVerifyPage').then((m) => ({
    default: m.SchoolStudentsVerifyPage,
  }))
);
const SchoolPassportVerifyPage = lazy(() =>
  import('./pages/app/school/SchoolPassportVerifyPage').then((m) => ({
    default: m.SchoolPassportVerifyPage,
  }))
);
const SchoolReportsPage = lazy(() =>
  import('./pages/app/school/SchoolReportsPage').then((m) => ({
    default: m.SchoolReportsPage,
  }))
);
const CompanyPartnershipsPage = lazy(() =>
  import('./pages/app/company/CompanyPartnershipsPage').then((m) => ({
    default: m.CompanyPartnershipsPage,
  }))
);
const CompanyProfilePage = lazy(() =>
  import('./pages/app/company/CompanyProfilePage').then((m) => ({
    default: m.CompanyProfilePage,
  }))
);
const CompanyJobsPage = lazy(() =>
  import('./pages/app/company/CompanyJobsPage').then((m) => ({
    default: m.CompanyJobsPage,
  }))
);
const CompanyEventsPage = lazy(() =>
  import('./pages/app/company/CompanyEventsPage').then((m) => ({
    default: m.CompanyEventsPage,
  }))
);
const StudentJobsPage = lazy(() =>
  import('./pages/app/student/StudentJobsPage').then((m) => ({
    default: m.StudentJobsPage,
  }))
);
const StudentEventsPage = lazy(() =>
  import('./pages/app/student/StudentEventsPage').then((m) => ({
    default: m.StudentEventsPage,
  }))
);
const StudentPassportPage = lazy(() =>
  import('./pages/app/student/StudentPassportPage').then((m) => ({
    default: m.StudentPassportPage,
  }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/app/admin/AdminUsersPage').then((m) => ({
    default: m.AdminUsersPage,
  }))
);
const AdminApprovalsPage = lazy(() =>
  import('./pages/app/admin/AdminApprovalsPage').then((m) => ({
    default: m.AdminApprovalsPage,
  }))
);
const AdminLeadsPage = lazy(() =>
  import('./pages/app/admin/AdminLeadsPage').then((m) => ({
    default: m.AdminLeadsPage,
  }))
);
const MessagesAndMeetingsPage = lazy(() =>
  import('./pages/app/shared/MessagesAndMeetingsPage').then((m) => ({
    default: m.MessagesAndMeetingsPage,
  }))
);

function RouteFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center text-sm text-slate-500">
      Đang tải giao diện...
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Public Landing & Public Skill Passport */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/passport/:code" element={<PublicPassportPage />} />

            {/* Auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* SCHOOL */}
            <Route element={<ProtectedRoute allowedRoles={['SCHOOL']} />}>
              <Route path="/app/school" element={<AppLayout />}>
                <Route index element={<RoleOverviewPage />} />
                <Route path="partnerships" element={<SchoolPartnershipsPage />} />
                <Route path="jobs" element={<SchoolJobsModerationPage />} />
                <Route path="events" element={<SchoolEventsPage />} />
                <Route path="students" element={<SchoolStudentsVerifyPage />} />
                <Route path="passports" element={<SchoolPassportVerifyPage />} />
                <Route path="messages" element={<MessagesAndMeetingsPage />} />
                <Route path="reports" element={<SchoolReportsPage />} />
              </Route>
            </Route>

            {/* COMPANY */}
            <Route element={<ProtectedRoute allowedRoles={['COMPANY']} />}>
              <Route path="/app/company" element={<AppLayout />}>
                <Route index element={<RoleOverviewPage />} />
                <Route path="partnerships" element={<CompanyPartnershipsPage />} />
                <Route path="profile" element={<CompanyProfilePage />} />
                <Route path="jobs" element={<CompanyJobsPage />} />
                <Route path="events" element={<CompanyEventsPage />} />
                <Route path="messages" element={<MessagesAndMeetingsPage />} />
              </Route>
            </Route>

            {/* STUDENT */}
            <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
              <Route path="/app/student" element={<AppLayout />}>
                <Route index element={<RoleOverviewPage />} />
                <Route path="passport" element={<StudentPassportPage />} />
                <Route path="jobs" element={<StudentJobsPage />} />
                <Route path="events" element={<StudentEventsPage />} />
                <Route path="messages" element={<MessagesAndMeetingsPage />} />
              </Route>
            </Route>

            {/* ADMIN */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/app/admin" element={<AppLayout />}>
                <Route index element={<RoleOverviewPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="approvals" element={<AdminApprovalsPage />} />
                <Route path="leads" element={<AdminLeadsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
