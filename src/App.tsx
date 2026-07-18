import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MarketingLayout from './layouts/MarketingLayout';
import DashboardLayout from './layouts/DashboardLayout';
import LandingPage from './pages/marketing/LandingPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import CallsPage from './pages/dashboard/CallsPage';
import LiveCallsPage from './pages/dashboard/LiveCallsPage';
import PatientsPage from './pages/dashboard/PatientsPage';
import AppointmentsPage from './pages/dashboard/AppointmentsPage';
import CalendarPage from './pages/dashboard/CalendarPage';
import AiConversationsPage from './pages/dashboard/AiConversationsPage';
import KnowledgeBasePage from './pages/dashboard/KnowledgeBasePage';
import NotificationsPage from './pages/dashboard/NotificationsPage';
import AnalyticsPage from './pages/dashboard/AnalyticsPage';
import ClinicSettingsPage from './pages/dashboard/ClinicSettingsPage';
import StaffManagementPage from './pages/dashboard/StaffManagementPage';
import BillingPage from './pages/dashboard/BillingPage';
import AdminDashboardPage from './pages/dashboard/AdminDashboardPage';
import ProfilePage from './pages/dashboard/ProfilePage';
import OnboardingPage from './pages/dashboard/OnboardingPage';
import LoginPage from './pages/auth/LoginPage';
import SignUpPage from './pages/auth/SignUpPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import { AuthProvider } from './contexts/AuthContext';
import AuthGuard from './components/auth/AuthGuard';
import GuestGuard from './components/auth/GuestGuard';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Marketing Routes */}
          <Route path="/" element={<MarketingLayout />}>
            <Route index element={<LandingPage />} />
            <Route path="pricing" element={<div className="p-8">Pricing Page</div>} />
          </Route>

          {/* Auth Routes (Guest Only) */}
          <Route element={<GuestGuard />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="signup" element={<SignUpPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
          </Route>

          {/* Authenticated Dashboard Routes */}
          <Route element={<AuthGuard />}>
            <Route path="/dashboard/onboarding" element={<OnboardingPage />} />
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="calls" element={<CallsPage />} />
              <Route path="calls/:id" element={<div className="p-8">Call Details</div>} />
              <Route path="live-calls" element={<LiveCallsPage />} />
              <Route path="patients" element={<PatientsPage />} />
              <Route path="appointments" element={<AppointmentsPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="ai-conversations" element={<AiConversationsPage />} />
              <Route path="knowledge-base" element={<KnowledgeBasePage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="settings" element={<ClinicSettingsPage />} />
              <Route path="staff" element={<StaffManagementPage />} />
              <Route path="billing" element={<BillingPage />} />
              <Route path="admin" element={<AdminDashboardPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
