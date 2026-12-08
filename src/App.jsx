import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ProtectedRoute } from "./components/auth/ProtectedRoute.jsx";
import { LandingPage } from "./pages/LandingPage.jsx";
import { CampusWingsPage } from "./pages/CampusWingsPage.jsx";
import { AiTriagePage } from "./pages/AiTriagePage.jsx";
import { AboutInstitutionPage } from "./pages/AboutInstitutionPage.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { RegisterPage } from "./pages/RegisterPage.jsx";
import { StudentDashboard } from "./pages/StudentDashboard.jsx";
import { ReportIssuePage } from "./pages/ReportIssuePage.jsx";
import { ComplaintDetailsPage } from "./pages/ComplaintDetailsPage.jsx";
import { ComplaintTrackingPage } from "./pages/ComplaintTrackingPage.jsx";
import { AdminDashboard } from "./pages/AdminDashboard.jsx";
import { AdminComplaintsPage } from "./pages/AdminComplaintsPage.jsx";
import { AdminAnalyticsPage } from "./pages/AdminAnalyticsPage.jsx";
import { AdminLocationsPage } from "./pages/AdminLocationsPage.jsx";
import { SettingsPage } from "./pages/SettingsPage.jsx";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Multi-Page Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/campus-wings" element={<CampusWingsPage />} />
          <Route path="/ai-triage" element={<AiTriagePage />} />
          <Route path="/about" element={<AboutInstitutionPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<LoginPage defaultPortal="admin" />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin/register" element={<RegisterPage defaultPortal="admin" />} />

          {/* Student Portal Routes */}
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={["student"]}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/report"
            element={
              <ProtectedRoute allowedRoles={["student", "admin"]}>
                <ReportIssuePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/tracking"
            element={
              <ProtectedRoute allowedRoles={["student"]}>
                <ComplaintTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/settings"
            element={
              <ProtectedRoute allowedRoles={["student"]}>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Shared Protected Ticket Details (enforces student ownership vs admin) */}
          <Route
            path="/complaints/:id"
            element={
              <ProtectedRoute allowedRoles={["student", "admin"]}>
                <ComplaintDetailsPage />
              </ProtectedRoute>
            }
          />

          {/* Administrator Console Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/complaints"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminComplaintsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminAnalyticsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/locations"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminLocationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Unified Settings & Profile Route */}
          <Route
            path="/settings"
            element={
              <ProtectedRoute allowedRoles={["student", "admin"]}>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={["student", "admin"]}>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
