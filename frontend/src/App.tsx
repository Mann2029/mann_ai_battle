import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from './components/common/States';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { MaintenanceIntelligence } from './components/MaintenanceIntelligence';

const HomePage = lazy(() => import('./pages/public/HomePage').then((m) => ({ default: m.HomePage })));
const AboutPage = lazy(() => import('./pages/public/InfoPages').then((m) => ({ default: m.AboutPage })));
const FeaturesPage = lazy(() => import('./pages/public/InfoPages').then((m) => ({ default: m.FeaturesPage })));
const HelpPage = lazy(() => import('./pages/public/InfoPages').then((m) => ({ default: m.HelpPage })));
const PolicyPage = lazy(() => import('./pages/public/InfoPages').then((m) => ({ default: m.PolicyPage })));
const NotFoundPage = lazy(() => import('./pages/public/InfoPages').then((m) => ({ default: m.NotFoundPage })));
const LoginPage = lazy(() => import('./pages/auth/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/auth/AuthPages').then((m) => ({ default: m.RegisterPage })));
const DashboardPage = lazy(() => import('./pages/student/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ComplaintListPage = lazy(() => import('./pages/student/ComplaintPages').then((m) => ({ default: m.ComplaintListPage })));
const NewComplaintPage = lazy(() => import('./pages/student/ComplaintPages').then((m) => ({ default: m.NewComplaintPage })));
const ComplaintDetailPage = lazy(() => import('./pages/student/ComplaintPages').then((m) => ({ default: m.ComplaintDetailPage })));
const LostFoundPage = lazy(() => import('./pages/CampusPages').then((m) => ({ default: m.LostFoundPage })));
const LostFoundDetailPage = lazy(() => import('./pages/CampusPages').then((m) => ({ default: m.LostFoundDetailPage })));
const AssistantPage = lazy(() => import('./pages/CampusPages').then((m) => ({ default: m.AssistantPage })));
const TimetablePage = lazy(() => import('./pages/CampusPages').then((m) => ({ default: m.TimetablePage })));
const ResourcesPage = lazy(() => import('./pages/CampusPages').then((m) => ({ default: m.ResourcesPage })));
const CampusDirectoryPage = lazy(() => import('./pages/CampusPages').then((m) => ({ default: m.CampusDirectoryPage })));
const EmergencyPage = lazy(() => import('./pages/CampusPages').then((m) => ({ default: m.EmergencyPage })));
const NotificationsPage = lazy(() => import('./pages/CampusPages').then((m) => ({ default: m.NotificationsPage })));
const SettingsPage = lazy(() => import('./pages/CampusPages').then((m) => ({ default: m.SettingsPage })));
const FacultyDashboardPage = lazy(() => import('./pages/RolePages').then((m) => ({ default: m.FacultyDashboardPage })));
const DepartmentStaffDashboardPage = lazy(() => import('./pages/RolePages').then((m) => ({ default: m.DepartmentStaffDashboardPage })));
const AdminDashboardPage = lazy(() => import('./pages/RolePages').then((m) => ({ default: m.AdminDashboardPage })));
const AuditLogsPage = lazy(() => import('./pages/RolePages').then((m) => ({ default: m.AuditLogsPage })));

export default function App() {
  return <Suspense fallback={<div className="route-loading"><LoadingState label="Loading CampusOne…" /></div>}>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="features" element={<FeaturesPage />} />
        <Route path="help" element={<HelpPage />} />
        <Route path="privacy" element={<PolicyPage kind="privacy" />} />
        <Route path="terms" element={<PolicyPage kind="terms" />} />
      </Route>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/app" element={<DashboardPage />} />
          <Route path="/app/complaints" element={<ComplaintListPage />} />
          <Route path="/app/complaints/new" element={<NewComplaintPage />} />
          <Route path="/app/complaints/:id" element={<ComplaintDetailPage />} />
          <Route path="/app/lost-found" element={<LostFoundPage />} />
          <Route path="/app/lost-found/:id" element={<LostFoundDetailPage />} />
          <Route path="/app/assistant" element={<AssistantPage />} />
          <Route path="/app/timetable" element={<TimetablePage />} />
          <Route path="/app/resources" element={<ResourcesPage />} />
          <Route path="/app/campus" element={<CampusDirectoryPage />} />
          <Route path="/app/emergency" element={<EmergencyPage />} />
          <Route path="/app/notifications" element={<NotificationsPage />} />
          <Route path="/app/settings" element={<SettingsPage />} />
          <Route element={<ProtectedRoute roles={['FACULTY', 'ADMIN']} />}>
            <Route path="/faculty" element={<FacultyDashboardPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['DEPARTMENT_STAFF', 'ADMIN']} />}>
            <Route path="/staff" element={<DepartmentStaffDashboardPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/intelligence" element={<MaintenanceIntelligence />} />
            <Route path="/admin/audit" element={<AuditLogsPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>;
}
