import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User
} from "lucide-react";
import { BrandLogo } from "../components/ui/BrandLogo.jsx";
import { INSTITUTION } from "../constants/campus.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  fetchUserProfile,
  mapAuthErrorMessage,
  registerStudent
} from "../services/authService.js";
import { normalizeEnvValue } from "../services/firebase.js";

export function RegisterPage({ defaultPortal = "student" }) {
  const { user, role, loading: authLoading, refreshProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const portalQuery = searchParams.get("portal");

  const [portalMode, setPortalMode] = useState(
    portalQuery === "admin" || defaultPortal === "admin" ? "admin" : "student"
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Shown after an administrator staff account is created and awaits role approval
  const [pendingAdminAccount, setPendingAdminAccount] = useState(null);
  const [checkingApproval, setCheckingApproval] = useState(false);
  const [approvalMessage, setApprovalMessage] = useState("");
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    if (portalQuery === "admin" || defaultPortal === "admin") {
      setPortalMode("admin");
    } else if (portalQuery === "student") {
      setPortalMode("student");
    }
  }, [portalQuery, defaultPortal]);

  if (!authLoading && user && !pendingAdminAccount && !submitting) {
    return <Navigate to={role === "admin" ? "/admin" : "/student"} replace />;
  }

  const isAdminTab = portalMode === "admin";
  const firebaseProjectId = normalizeEnvValue(
    import.meta.env.VITE_FIREBASE_PROJECT_ID,
    "VITE_FIREBASE_PROJECT_ID"
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setApprovalMessage("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim().includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await registerStudent({
        name,
        email,
        password,
        department,
        requestedRole: isAdminTab ? "admin" : "student"
      });
      await refreshProfile();

      if (isAdminTab) {
        setPendingAdminAccount({
          uid: created.uid,
          email: created.email,
          name: created.name
        });
      } else {
        navigate("/student", { replace: true });
      }
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckAdminApproval = async () => {
    if (!pendingAdminAccount?.uid) return;
    setCheckingApproval(true);
    setApprovalMessage("");
    try {
      const latest = await fetchUserProfile(pendingAdminAccount.uid);
      await refreshProfile();
      if (latest?.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        setApprovalMessage(
          `Role is still "${latest?.role || "student"}". Set role to "admin" in Firestore Console, then click Check Approval again.`
        );
      }
    } catch (err) {
      setApprovalMessage(err?.message || "Unable to verify role right now.");
    } finally {
      setCheckingApproval(false);
    }
  };

  const handleCopyUid = async () => {
    if (!pendingAdminAccount?.uid) return;
    await navigator.clipboard.writeText(pendingAdminAccount.uid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 2000);
  };

  const consoleUserDocUrl =
    firebaseProjectId && pendingAdminAccount?.uid
      ? `https://console.firebase.google.com/project/${firebaseProjectId}/firestore/databases/-default-/data/~2Fusers~2F${pendingAdminAccount.uid}`
      : null;

  return (
    <div className="min-h-screen bg-[#f5f5f5] grid lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-5 bg-navy-900 text-white p-10 flex-col justify-between">
        <div>
          <Link to="/" className="inline-block">
            <BrandLogo dark />
          </Link>
          <div className="mt-14 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              {INSTITUTION.fullName}
            </p>
            <h1 className="text-3xl font-bold tracking-tight leading-snug">
              {isAdminTab
                ? "Administrator Registration"
                : "Student Registration"}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              {isAdminTab
                ? "Register a college staff or maintenance coordinator account to manage NMIET complaints, assign departments, and verify issue resolutions."
                : "Register to submit campus infrastructure reports, attach supporting photos, view AI triage recommendations, and follow real maintenance progress across NMIET."}
            </p>
          </div>
        </div>

        <div className="rounded-[4px] bg-white/5 border border-white/10 p-4 text-xs text-slate-300 space-y-1.5">
          <p className="font-semibold text-white">Security & Role Policy</p>
          <p>
            {isAdminTab
              ? "To prevent unauthorised access, self-registered administrator requests are created with requestedRole: admin and require institutional role activation in Cloud Firestore."
              : "Self-registered student accounts are provisioned strictly with Student permissions and scoped access to their own complaints."}
          </p>
        </div>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-5">
          <div className="lg:hidden">
            <Link to="/" className="inline-block">
              <BrandLogo />
            </Link>
          </div>

          {!pendingAdminAccount ? (
            <>
              {/* Two Registration Options: Student vs Admin */}
              <div
                role="tablist"
                aria-label="Select account registration type"
                className="grid grid-cols-2 gap-1 p-1 bg-slate-200/80 rounded-[4px] border border-slate-300/70"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isAdminTab}
                  onClick={() => {
                    setPortalMode("student");
                    setError("");
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-[3px] text-xs font-semibold transition ${
                    !isAdminTab
                      ? "bg-white text-navy-900 shadow-subtle"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <GraduationCap className="h-4 w-4" />
                  Student Register
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isAdminTab}
                  onClick={() => {
                    setPortalMode("admin");
                    setError("");
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-[3px] text-xs font-semibold transition ${
                    isAdminTab
                      ? "bg-navy-900 text-white shadow-subtle"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Register
                </button>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {isAdminTab
                    ? "Create an administrator account"
                    : "Create your student account"}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {isAdminTab
                    ? "Register college staff credentials (requires Firestore role activation)."
                    : `Report and track campus maintenance issues at ${INSTITUTION.shortName}.`}
                </p>
              </div>

              {error ? (
                <div role="alert" className="rounded-[4px] bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-sm text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}

              <div className="cf-card p-6 sm:p-7">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="reg-name" className="cf-label">
                      {isAdminTab ? "Staff / Admin Name" : "Full Name"}{" "}
                      <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-name"
                        type="text"
                        maxLength={120}
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={
                          isAdminTab
                            ? "e.g. Prof. Ramesh Deshmukh"
                            : "e.g. Aarav Kulkarni"
                        }
                        className="cf-input pl-9"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-email" className="cf-label">
                      {isAdminTab ? "College / Staff Email" : "Email Address"}{" "}
                      <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-email"
                        type="email"
                        maxLength={254}
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          isAdminTab
                            ? "admin@nmiet.edu.in"
                            : "name@nmiet.edu.in"
                        }
                        className="cf-input pl-9"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-dept" className="cf-label">
                      {isAdminTab
                        ? "Administrative Division / Maintenance Cell"
                        : "Academic Department (Optional)"}
                    </label>
                    <div className="relative">
                      {isAdminTab ? (
                        <Building2 className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      ) : (
                        <GraduationCap className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      )}
                      <input
                        id="reg-dept"
                        type="text"
                        maxLength={120}
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder={
                          isAdminTab
                            ? "e.g. Campus Maintenance Office"
                            : "e.g. Computer Engineering"
                        }
                        className="cf-input pl-9"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-password" className="cf-label">
                        Password <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="reg-password"
                          type="password"
                          autoComplete="new-password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          className="cf-input pl-9"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-confirm" className="cf-label">
                        Confirm <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="reg-confirm"
                          type="password"
                          autoComplete="new-password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter"
                          className="cf-input pl-9"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className={
                      isAdminTab
                        ? "cf-btn-accent w-full py-2.5 mt-1"
                        : "cf-btn-primary w-full py-2.5 mt-1"
                    }
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Creating account...
                      </>
                    ) : (
                      <>
                        {isAdminTab
                          ? "Register Admin Request"
                          : "Register Student Account"}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="cf-card p-6 sm:p-7 space-y-5 border-teal-200">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-[4px] bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-navy-900">
                    Staff Account Created — Role Activation Required
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    <strong>{pendingAdminAccount.email}</strong> is now
                    registered in Firebase Authentication with{" "}
                    <code className="font-mono bg-slate-100 px-1 rounded">
                      requestedRole: &quot;admin&quot;
                    </code>
                    .
                  </p>
                </div>
              </div>

              <div className="rounded-[4px] bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-600">User UID:</span>
                  <button
                    type="button"
                    onClick={handleCopyUid}
                    className="inline-flex items-center gap-1 text-brand-600 font-semibold hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedUid ? "Copied" : "Copy UID"}
                  </button>
                </div>
                <p className="font-mono text-[11px] text-slate-800 break-all">
                  {pendingAdminAccount.uid}
                </p>
              </div>

              <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
                <p className="font-semibold text-slate-900">
                  One-time Institutional Activation:
                </p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>
                    Open your user record in Cloud Firestore Console using the
                    button below.
                  </li>
                  <li>
                    Change the <code className="font-mono">role</code> field from{" "}
                    <code className="font-mono">&quot;student&quot;</code> to{" "}
                    <code className="font-mono">&quot;admin&quot;</code> and click{" "}
                    <strong>Update</strong>.
                  </li>
                  <li>
                    Click <strong>Verify & Open Admin Console</strong> below.
                  </li>
                </ol>
              </div>

              {approvalMessage ? (
                <div className="rounded-[4px] bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                  {approvalMessage}
                </div>
              ) : null}

              <div className="space-y-2.5">
                {consoleUserDocUrl ? (
                  <a
                    href={consoleUserDocUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="cf-btn-secondary w-full"
                  >
                    Open Document in Firebase Console
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}

                <button
                  type="button"
                  disabled={checkingApproval}
                  onClick={handleCheckAdminApproval}
                  className="cf-btn-accent w-full"
                >
                  {checkingApproval ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Checking Role...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      Verify & Open Admin Console
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    setPendingAdminAccount(null);
                    navigate("/admin/login");
                  }}
                  className="w-full text-center text-xs text-slate-500 hover:text-slate-800 pt-1"
                >
                  Sign out and return to Admin Login
                </button>
              </div>
            </div>
          )}

          <p className="text-center text-sm text-slate-600">
            Already registered?{" "}
            <Link
              to={isAdminTab ? "/admin/login" : "/login"}
              className="font-semibold text-brand-600 hover:text-brand-700"
            >
              {isAdminTab ? "Sign in to Admin Console" : "Sign in to CampusFix"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
