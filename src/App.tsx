import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { ToastProvider } from './components/ToastProvider.tsx';
import { AuthProvider } from './lib/auth.tsx';
import { AdminAcademicsPage } from './pages/admin/AdminAcademicsPage.tsx';
import { AdminAdmissionsPage } from './pages/admin/AdminAdmissionsPage.tsx';
import { AdminAttendancePage } from './pages/admin/AdminAttendancePage.tsx';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage.tsx';
import { AdminCmsPage } from './pages/admin/AdminCmsPage.tsx';
import { AdminFeesPage } from './pages/admin/AdminFeesPage.tsx';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage.tsx';
import { AdminPointsPage } from './pages/admin/AdminPointsPage.tsx';
import { AdminResultsPage } from './pages/admin/AdminResultsPage.tsx';
import { AdminTimetablePage } from './pages/admin/AdminTimetablePage.tsx';
import { AdminUsersPage } from './pages/admin/AdminUsersPage.tsx';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.tsx';
import { LoginPage } from './pages/auth/LoginPage.tsx';
import { UnauthorizedPage } from './pages/auth/UnauthorizedPage.tsx';
import { AboutPage } from './pages/public/AboutPage.tsx';
import { AchievementsPage } from './pages/public/AchievementsPage.tsx';
import { AdmissionsPage } from './pages/public/AdmissionsPage.tsx';
import { BlogDetailPage } from './pages/public/BlogDetailPage.tsx';
import { BlogListPage } from './pages/public/BlogListPage.tsx';
import { ClassesPage } from './pages/public/ClassesPage.tsx';
import { GalleryPage } from './pages/public/GalleryPage.tsx';
import { HomePage } from './pages/public/HomePage.tsx';
import { LocationPage } from './pages/public/LocationPage.tsx';
import { ServicesPage } from './pages/public/ServicesPage.tsx';
import { StudentAssignmentsPage } from './pages/student/StudentAssignmentsPage.tsx';
import { StudentAttendancePage } from './pages/student/StudentAttendancePage.tsx';
import { StudentClassesPage } from './pages/student/StudentClassesPage.tsx';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage.tsx';
import { StudentFeesPage } from './pages/student/StudentFeesPage.tsx';
import { StudentIdCardPage } from './pages/student/StudentIdCardPage.tsx';
import { StudentLedgerPage } from './pages/student/StudentLedgerPage.tsx';
import { StudentTestsPage } from './pages/student/StudentTestsPage.tsx';
import { TeacherAttendancePage } from './pages/teacher/TeacherAttendancePage.tsx';
import { TeacherClassesPage } from './pages/teacher/TeacherClassesPage.tsx';
import { TeacherDashboardPage } from './pages/teacher/TeacherDashboardPage.tsx';
import { TeacherLedgerPage } from './pages/teacher/TeacherLedgerPage.tsx';
import { TeacherResourcesPage } from './pages/teacher/TeacherResourcesPage.tsx';
import { TeacherTestGradingPage } from './pages/teacher/TeacherTestGradingPage.tsx';
import { TeacherTestsPage } from './pages/teacher/TeacherTestsPage.tsx';

function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="max-w-xl mx-auto px-6 py-28 text-center space-y-5">
        <p className="text-xs font-mono text-[#8A6710]">HTTP 404</p>
        <h1 className="font-serif text-4xl font-medium text-[#002157]">Page Not Found</h1>
        <p className="text-sm text-[#475569]">
          The requested page does not exist on the Cornerstone School portal.
        </p>
        <Link
          to="/"
          className="inline-block px-5 py-2.5 text-sm font-semibold rounded bg-[#002157] text-white hover:bg-[#0B2D6B]"
        >
          Return to Homepage
        </Link>
      </div>
    </PublicLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Website (9 core routes) */}
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/classes" element={<ClassesPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route path="/location" element={<LocationPage />} />
            <Route path="/admissions" element={<AdmissionsPage />} />

            {/* Authentication & Access */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Phase 2 RBAC-Protected Admin & Sub-Admin Modules */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN']}>
                  <AdminOverviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN']}>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/academics"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN']}>
                  <AdminAcademicsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/admissions"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN']}>
                  <AdminAdmissionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/timetable"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN']}>
                  <AdminTimetablePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/attendance"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN']}>
                  <AdminAttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/fees"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN']}>
                  <AdminFeesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/cms"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN']}>
                  <AdminCmsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-logs"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                  <AdminAuditLogsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/results"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN', 'TEACHER']}>
                  <AdminResultsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/points"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SUB_ADMIN']}>
                  <AdminPointsPage />
                </ProtectedRoute>
              }
            />

            {/* Phase 3 Teacher Workspace Routes */}
            <Route
              path="/teacher"
              element={
                <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN']}>
                  <TeacherDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/classes"
              element={
                <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN']}>
                  <TeacherClassesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/attendance"
              element={
                <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN']}>
                  <TeacherAttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/ledger"
              element={
                <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN']}>
                  <TeacherLedgerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/tests"
              element={
                <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN']}>
                  <TeacherTestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/tests/:id/grading"
              element={
                <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN']}>
                  <TeacherTestGradingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/resources"
              element={
                <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN']}>
                  <TeacherResourcesPage />
                </ProtectedRoute>
              }
            />

            {/* Phase 3 Student Workspace Routes */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/classes"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
                  <StudentClassesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/tests"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
                  <StudentTestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/assignments"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
                  <StudentAssignmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/ledger"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
                  <StudentLedgerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/attendance"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
                  <StudentAttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/fees"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
                  <StudentFeesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/id-card"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
                  <StudentIdCardPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
