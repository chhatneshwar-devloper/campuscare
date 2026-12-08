import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ToastContainer from './components/common/ToastContainer';
import { LoadingSpinner } from './components/common/UI';

import PublicLayout from './components/layout/PublicLayout';
import DashboardLayout from './components/layout/DashboardLayout';

import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import FeaturesPage from './pages/public/FeaturesPage';
import NotFoundPage from './pages/public/NotFoundPage';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

import StudentDashboard from './pages/student/StudentDashboard';
import StaffDashboard from './pages/staff/StaffDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminComplaintsPage from './pages/admin/AdminComplaintsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminCampusPage from './pages/admin/AdminCampusPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';

import SubmitComplaintPage from './pages/complaints/SubmitComplaintPage';
import MyComplaintsPage from './pages/complaints/MyComplaintsPage';
import TrackComplaintPage from './pages/complaints/TrackComplaintPage';
import ComplaintDetailsPage from './pages/complaints/ComplaintDetailsPage';

import AIAssistantPage from './pages/ai/AIAssistantPage';
import CampusMapPage from './pages/map/CampusMapPage';
import NotificationsPage from './pages/common/NotificationsPage';
import ProfilePage from './pages/common/ProfilePage';
import SettingsPage from './pages/common/SettingsPage';
import HelpSupportPage from './pages/common/HelpSupportPage';

import LostFoundPage from './pages/services/LostFoundPage';
import AnnouncementsPage from './pages/services/AnnouncementsPage';
import TimetablePage from './pages/services/TimetablePage';
import LibraryPage from './pages/services/LibraryPage';
import HostelPage from './pages/services/HostelPage';
import MessPage from './pages/services/MessPage';
import TransportPage from './pages/services/TransportPage';
import MaintenancePage from './pages/services/MaintenancePage';
import EmergencyPage from './pages/services/EmergencyPage';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner label="Verifying session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    const fallback =
      user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }
  return children;
}

function PublicOrDashboardMap() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (user) {
    return (
      <DashboardLayout />
    );
  }
  return <PublicLayout />;
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <ToastContainer />
          <Routes>
            {/* Public Marketing & Auth Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Campus Map & Emergency accessible both publicly and inside dashboard */}
            <Route element={<PublicOrDashboardMap />}>
              <Route path="/campus-map" element={<CampusMapPage />} />
              <Route path="/emergency" element={<EmergencyPage />} />
            </Route>

            {/* Protected Dashboard Routes */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              {/* Student */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute roles={['student']}>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="/submit-complaint" element={<SubmitComplaintPage />} />
              <Route path="/my-complaints" element={<MyComplaintsPage />} />
              <Route path="/track-complaint" element={<TrackComplaintPage />} />
              <Route path="/complaints/:id" element={<ComplaintDetailsPage />} />
              <Route path="/ai-assistant" element={<AIAssistantPage />} />

              {/* Staff */}
              <Route
                path="/staff"
                element={
                  <ProtectedRoute roles={['staff', 'admin']}>
                    <StaffDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Admin */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/complaints"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminComplaintsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminUsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/campus"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminCampusPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/audit-logs"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminAuditLogsPage />
                  </ProtectedRoute>
                }
              />

              {/* Campus Services & Common */}
              <Route path="/lost-found" element={<LostFoundPage />} />
              <Route path="/announcements" element={<AnnouncementsPage />} />
              <Route path="/timetable" element={<TimetablePage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route path="/hostel" element={<HostelPage />} />
              <Route path="/mess" element={<MessPage />} />
              <Route path="/transport" element={<TransportPage />} />
              <Route path="/maintenance" element={<MaintenancePage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/help" element={<HelpSupportPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
