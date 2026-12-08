import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2, AlertTriangle, RefreshCw, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { firebaseConfigErrors } from "../../services/firebase.js";
import { evaluateRouteAccess } from "../../utils/authHelpers.js";

export function ProtectedRoute({ allowedRoles, children }) {
  const {
    user,
    role,
    loading,
    authError,
    isFirebaseConfigured,
    refreshProfile,
    logout
  } = useAuth();
  const location = useLocation();
  const [retrying, setRetrying] = useState(false);

  const decision = evaluateRouteAccess({
    isFirebaseConfigured,
    loading,
    user,
    role,
    authError,
    allowedRoles,
    currentPath: `${location.pathname}${location.search}`
  });

  if (decision.action === "config-error") {
    return (
      <div
        role="alert"
        className="min-h-screen bg-slate-50 flex items-center justify-center p-6"
      >
        <div className="cf-card max-w-lg w-full p-6 border-amber-200 space-y-2">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="h-5 w-5 text-amber-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Firebase Configuration Required
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                CampusFix authentication and Cloud Firestore require valid{" "}
                <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">
                  VITE_FIREBASE_*
                </code>{" "}
                environment variables in{" "}
                <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">
                  .env.local
                </code>{" "}
                or Vercel Project Settings.
              </p>
              {firebaseConfigErrors.length > 0 ? (
                <p className="mt-2 text-xs text-amber-900">
                  Missing or malformed keys:{" "}
                  <span className="font-mono font-semibold">
                    {firebaseConfigErrors.join(", ")}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (decision.action === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-slate-50 flex items-center justify-center"
      >
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-navy-900" aria-hidden="true" />
          <span>Verifying campus session...</span>
        </div>
      </div>
    );
  }

  if (decision.action === "profile-error") {
    const handleRetry = async () => {
      setRetrying(true);
      try {
        await refreshProfile();
      } finally {
        setRetrying(false);
      }
    };

    return (
      <div
        role="alert"
        className="min-h-screen bg-[#f5f5f5] flex items-center justify-center p-6"
      >
        <div className="cf-card max-w-md w-full p-6 border-red-200 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="h-5 w-5 text-red-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Unable to Verify Campus Account Role
              </h2>
              <p className="mt-1 text-sm text-slate-600">{authError}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={logout}
              className="cf-btn-secondary text-xs"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
            <button
              type="button"
              disabled={retrying}
              onClick={handleRetry}
              className="cf-btn-primary text-xs"
            >
              {retrying ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Retrying...
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Profile Check
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (decision.action === "redirect") {
    return <Navigate to={decision.to} replace />;
  }

  return children;
}
