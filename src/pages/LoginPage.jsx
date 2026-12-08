import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck
} from "lucide-react";
import { BrandLogo } from "../components/ui/BrandLogo.jsx";
import { INSTITUTION } from "../constants/campus.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  completeGoogleRedirectIfPending,
  loginWithEmail,
  loginWithGoogle,
  mapAuthErrorMessage,
  sendResetPassword
} from "../services/authService.js";

function resolveInitialPortal(defaultPortal, portalQuery, redirectParam) {
  if (portalQuery === "admin" || defaultPortal === "admin") return "admin";
  if (portalQuery === "student" || defaultPortal === "student") return "student";
  if (redirectParam?.startsWith("/admin")) return "admin";
  if (redirectParam?.startsWith("/student")) return "student";
  return null;
}

export function LoginPage({ defaultPortal = null }) {
  const { user, role, loading: authLoading, refreshProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const portalQuery = searchParams.get("portal");

  const [portalMode, setPortalMode] = useState(() =>
    resolveInitialPortal(defaultPortal, portalQuery, redirectParam)
  );
  const portalModeRef = useRef(portalMode);
  portalModeRef.current = portalMode;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [pendingActivationUid, setPendingActivationUid] = useState("");
  const [resetMode, setResetMode] = useState(false);
  const [resetMessage, setResetMessage] = useState("");

  useEffect(() => {
    const resolved = resolveInitialPortal(defaultPortal, portalQuery, redirectParam);
    if (resolved) {
      setPortalMode(resolved);
    }
  }, [portalQuery, defaultPortal, redirectParam]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await completeGoogleRedirectIfPending();
        if (!active || !res) return;
        const targetPortal = res.pendingPortal || portalModeRef.current || "student";
        await completeAuthenticatedLogin(res.profile, targetPortal);
      } catch (err) {
        if (active) setError(mapAuthErrorMessage(err));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!authLoading && user && !submitting) {
    if (portalMode === "admin" && role !== "admin") {
      // Allow switching away from a student session when selecting Administrator Login
    } else {
      const safeRedirect =
        redirectParam && redirectParam.startsWith("/") ? redirectParam : null;
      if (safeRedirect) {
        return <Navigate to={safeRedirect} replace />;
      }
      return <Navigate to={role === "admin" ? "/admin" : "/student"} replace />;
    }
  }

  const completeAuthenticatedLogin = async (
    profile,
    activePortal = portalModeRef.current || "student"
  ) => {
    const resolvedRole = profile?.role === "admin" ? "admin" : "student";
    if (activePortal === "admin" && resolvedRole !== "admin") {
      await logout();
      if (profile?.requestedRole === "admin") {
        setPendingActivationUid(profile.uid);
        setError(
          `Staff account (${profile.email}) is pending activation because its Firestore role is still "student". Set role to "admin" in Firebase Console, then sign in again.`
        );
      } else {
        setPendingActivationUid("");
        setError(
          "Access denied: This account has Student permissions. Only authorised NMIET administrator accounts can access the Administrator Console."
        );
      }
      return;
    }

    setPendingActivationUid("");
    await refreshProfile();
    const safeRedirect =
      redirectParam && redirectParam.startsWith("/") ? redirectParam : null;
    if (safeRedirect) {
      navigate(safeRedirect, { replace: true });
      return;
    }
    navigate(resolvedRole === "admin" ? "/admin" : "/student", {
      replace: true
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setPendingActivationUid("");
    setResetMessage("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const { profile } = await loginWithEmail({ email, password });
      await completeAuthenticatedLogin(profile);
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setPendingActivationUid("");
    setResetMessage("");
    setSubmitting(true);
    try {
      const res = await loginWithGoogle(portalMode || "student");
      if (res?.redirecting) return;
      await completeAuthenticatedLogin(res.profile);
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setResetMessage("");
    if (!email.trim()) {
      setError(
        "Enter your registered email address to receive a password reset link."
      );
      return;
    }
    setSubmitting(true);
    try {
      await sendResetPassword(email);
      setResetMessage(
        "Password reset instructions have been sent if an account exists for that address."
      );
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const isAdminTab = portalMode === "admin";

  return (
    <div className="min-h-screen bg-[#f5f5f5] grid lg:grid-cols-12">
      {/* Left Institutional Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-navy-900 text-white p-10 flex-col justify-between">
        <div>
          <Link to="/" className="inline-block">
            <BrandLogo dark />
          </Link>
          <div className="mt-14 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              {INSTITUTION.shortName}{" "}
              {portalMode === null
                ? "Smart Campus Access"
                : isAdminTab
                ? "College Administration & Maintenance"
                : "Student Issue Portal"}
            </p>
            <h1 className="text-3xl font-bold tracking-tight leading-snug">
              {portalMode === null
                ? "Choose Your CampusFix Portal"
                : isAdminTab
                ? "Administrator Console Login"
                : "Student Portal Login"}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              {portalMode === null
                ? "Select Student Login to submit and track campus maintenance complaints, or Administrator Login for NMIET college staff managing and resolving issues."
                : isAdminTab
                ? "Authorised NMIET college staff and maintenance coordinators sign in here to view all campus complaints, assign departments, mark issues resolved, attach resolution notes/photos, and inspect analytics."
                : "Sign in with your student credentials to submit campus maintenance issues across A, B & C Wings, view AI priority triage, and track live repair status."}
            </p>
          </div>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-6 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" />
            <span>Role-based access enforced by Cloud Firestore Rules</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" />
            <span>Covers A Wing, B Wing, C Wing & C Wing Library</span>
          </div>
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-5">
          <div className="lg:hidden">
            <Link to="/" className="inline-block">
              <BrandLogo />
            </Link>
          </div>

          {portalMode === null ? (
            /* Step 1: Two Clear Login Options (Student vs Administrator) */
            <div className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Sign in to CampusFix
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Choose whether you are signing in as a Student or as an NMIET
                  College Administrator.
                </p>
              </div>

              <div className="space-y-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setPortalMode("student");
                    setError("");
                    setPendingActivationUid("");
                    setResetMessage("");
                  }}
                  className="cf-card w-full p-5 text-left hover:border-brand-600 hover:shadow-elevated transition flex items-start justify-between gap-4 group"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="h-10 w-10 rounded-[4px] bg-brand-50 border border-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-navy-900 group-hover:text-brand-600 transition">
                        Student Login
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                        Report campus issues across A, B & C Wings, view AI
                        priority assessment, and track repair progress.
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand-600 shrink-0 mt-1 transition" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPortalMode("admin");
                    setError("");
                    setPendingActivationUid("");
                    setResetMessage("");
                  }}
                  className="cf-card w-full p-5 text-left hover:border-navy-900 hover:shadow-elevated transition flex items-start justify-between gap-4 group"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="h-10 w-10 rounded-[4px] bg-navy-900 text-white flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-navy-900 group-hover:text-brand-600 transition">
                        Administrator Login
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                        College staff & maintenance coordinators view all
                        complaints, assign departments, and resolve issues.
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-navy-900 shrink-0 mt-1 transition" />
                </button>
              </div>

              <p className="text-center text-sm text-slate-600 pt-1">
                Don&apos;t have an account yet?{" "}
                <Link
                  to="/register"
                  className="font-semibold text-brand-600 hover:text-brand-700"
                >
                  Register here
                </Link>
              </p>
            </div>
          ) : (
            /* Step 2: Role-Specific Sign In Form */
            <>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPortalMode(null);
                    setError("");
                    setPendingActivationUid("");
                    setResetMessage("");
                    setResetMode(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  All login options
                </button>
              </div>

              {/* Portal Role Switcher Tabs */}
              <div
                role="tablist"
                aria-label="Select portal login type"
                className="grid grid-cols-2 gap-1 p-1 bg-slate-200/80 rounded-[4px] border border-slate-300/70"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isAdminTab}
                  onClick={() => {
                    setPortalMode("student");
                    setError("");
                    setPendingActivationUid("");
                    setResetMessage("");
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-[3px] text-xs font-semibold transition ${
                    !isAdminTab
                      ? "bg-white text-navy-900 shadow-subtle"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <GraduationCap className="h-4 w-4" />
                  Student Login
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isAdminTab}
                  onClick={() => {
                    setPortalMode("admin");
                    setError("");
                    setPendingActivationUid("");
                    setResetMessage("");
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-[3px] text-xs font-semibold transition ${
                    isAdminTab
                      ? "bg-navy-900 text-white shadow-subtle"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Administrator Login
                </button>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {resetMode
                    ? "Reset your password"
                    : isAdminTab
                    ? "Administrator Sign In"
                    : "Student Sign In"}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {resetMode
                    ? "Enter your account email to receive a password reset link."
                    : isAdminTab
                    ? "Restricted to authorised NMIET staff accounts."
                    : "Access your Student Dashboard, Issue Reporting & Tracking."}
                </p>
              </div>

              {!authLoading && user && isAdminTab && role !== "admin" ? (
                <div className="rounded-[4px] bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-2">
                  <p className="font-semibold">
                    Currently signed in as a Student ({user.email})
                  </p>
                  <p>
                    Sign out of your student session first if you want to log in
                    with an Administrator account.
                  </p>
                  <button
                    type="button"
                    onClick={logout}
                    className="cf-btn-secondary py-1.5 px-3 text-xs"
                  >
                    Sign Out Current Session
                  </button>
                </div>
              ) : null}

              {error ? (
                <div className="rounded-[4px] bg-red-50 border border-red-200 p-3.5 text-sm text-red-800 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                  {pendingActivationUid && import.meta.env.VITE_FIREBASE_PROJECT_ID ? (
                    <div className="pl-6">
                      <a
                        href={`https://console.firebase.google.com/project/${import.meta.env.VITE_FIREBASE_PROJECT_ID}/firestore/databases/-default-/data/~2Fusers~2F${pendingActivationUid}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 underline hover:text-brand-800"
                      >
                        Open users/{pendingActivationUid} in Firebase Console →
                      </a>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {resetMessage ? (
                <div className="rounded-[4px] bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5 text-sm text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{resetMessage}</span>
                </div>
              ) : null}

              <div className="cf-card p-6 sm:p-7 space-y-5">
                <form
                  onSubmit={resetMode ? handleResetPassword : handleSubmit}
                  className="space-y-4"
                >
                  <div>
                    <label htmlFor="login-email" className="cf-label">
                      {isAdminTab ? "Staff / Admin Email" : "Email Address"}
                    </label>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          isAdminTab ? "admin@nmiet.edu.in" : "student@nmiet.edu.in"
                        }
                        className="cf-input pl-9"
                      />
                    </div>
                  </div>

                  {!resetMode ? (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="login-password" className="cf-label mb-0">
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setResetMode(true);
                            setError("");
                            setPendingActivationUid("");
                            setResetMessage("");
                          }}
                          className="text-xs font-medium text-brand-600 hover:text-brand-700"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-password"
                          type="password"
                          autoComplete="current-password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="cf-input pl-9"
                        />
                      </div>
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={submitting}
                    className={
                      isAdminTab
                        ? "cf-btn-accent w-full py-2.5"
                        : "cf-btn-primary w-full py-2.5"
                    }
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : resetMode ? (
                      "Send Reset Link"
                    ) : (
                      <>
                        {isAdminTab
                          ? "Sign In to Admin Console"
                          : "Sign In to Student Portal"}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                {resetMode ? (
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(false);
                      setError("");
                      setResetMessage("");
                    }}
                    className="cf-btn-secondary w-full"
                  >
                    Back to Sign In
                  </button>
                ) : (
                  <>
                    <div className="relative flex items-center py-1">
                      <div className="flex-grow border-t border-slate-200" />
                      <span className="shrink mx-3 text-xs uppercase tracking-wider text-slate-400">
                        or continue with
                      </span>
                      <div className="flex-grow border-t border-slate-200" />
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleGoogleSignIn}
                      className="cf-btn-secondary w-full py-2.5"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91z"
                        />
                      </svg>
                      Continue with Google
                    </button>
                  </>
                )}
              </div>

              {!isAdminTab ? (
                <p className="text-center text-sm text-slate-600">
                  New student at {INSTITUTION.shortName}?{" "}
                  <Link
                    to="/register"
                    className="font-semibold text-brand-600 hover:text-brand-700"
                  >
                    Create a student account
                  </Link>
                </p>
              ) : (
                <div className="text-center text-xs text-slate-500 space-y-1.5">
                  <p>
                    Need a college administrator account?{" "}
                    <Link
                      to="/admin/register"
                      className="font-semibold text-brand-600 hover:text-brand-700"
                    >
                      Register Admin Request
                    </Link>
                  </p>
                  <p>
                    Admin access requires institutional activation in Cloud
                    Firestore (
                    <code className="font-mono text-[11px] bg-slate-200/70 px-1 py-0.5 rounded">
                      role: &quot;admin&quot;
                    </code>
                    ).
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
