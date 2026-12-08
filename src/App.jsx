import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ProtectedRoute } from "./components/auth/ProtectedRoute.jsx";
import { ErrorBoundary } from "./components/ui/ErrorBoundary.jsx";
import { LandingPage } from "./pages/LandingPage.jsx";

const CampusWingsPage = lazy(() =>
  import("./pages/CampusWingsPage.jsx").then((m) => ({ default: m.CampusWingsPage }))
);
const AiTriagePage = lazy(() =>
  import("./pages/AiTriagePage.jsx").then((m) => ({ default: m.AiTriagePage }))
);
const AboutInstitutionPage = lazy(() =>
  import("./pages/AboutInstitutionPage.jsx").then((m) => ({
    default: m.AboutInstitutionPage
  }))
);
const LoginPage = lazy(() =>
  import("./pages/LoginPage.jsx").then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import("./pages/RegisterPage.jsx").then((m) => ({ default: m.RegisterPage }))
);
const StudentDashboard = lazy(() =>
  import("./pages/StudentDashboard.jsx").then((m) => ({
    default: m.StudentDashboard
  }))
);
const ReportIssuePage = lazy(() =>
  import("./pages/ReportIssuePage.jsx").then((m) => ({ default: m.ReportIssuePage }))
);
const ComplaintDetailsPage = lazy(() =>
  import("./pages/ComplaintDetailsPage.jsx").then((m) => ({
    default: m.ComplaintDetailsPage
  }))
);
const ComplaintTrackingPage = lazy(() =>
  import("./pages/ComplaintTrackingPage.jsx").then((m) => ({
    default: m.ComplaintTrackingPage
  }))
);
const AdminDashboard = lazy(() =>
  import("./pages/AdminDashboard.jsx").then((m) => ({ default: m.AdminDashboard }))
);
const AdminComplaintsPage = lazy(() =>
  import("./pages/AdminComplaintsPage.jsx").then((m) => ({
    default: m.AdminComplaintsPage
  }))
);
const AdminAnalyticsPage = lazy(() =>
  import("./pages/AdminAnalyticsPage.jsx").then((m) => ({
    default: m.AdminAnalyticsPage
  }))
);
const AdminLocationsPage = lazy(() =>
  import("./pages/AdminLocationsPage.jsx").then((m) => ({
    default: m.AdminLocationsPage
  }))
);
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage.jsx").then((m) => ({ default: m.SettingsPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-[#f5f5f5] flex items-center justify-center p-6"
    >
      <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-hidden="true" />
        <span>Loading CampusFix workspace...</span>
      </div>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoadingFallback />}>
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
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
