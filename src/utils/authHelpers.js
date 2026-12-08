/**
 * Pure authentication, redirect sanitization, and RBAC decision helpers.
 */

export function sanitizeRedirectPath(target) {
  if (typeof target !== "string") return null;
  const trimmed = target.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return null;
  }
  return trimmed;
}

export function evaluateRouteAccess({
  isFirebaseConfigured,
  loading,
  user,
  role,
  authError,
  allowedRoles,
  currentPath = "/"
}) {
  if (!isFirebaseConfigured) {
    return { action: "config-error" };
  }
  if (loading) {
    return { action: "loading" };
  }
  if (!user) {
    return {
      action: "redirect",
      to: `/login?redirect=${encodeURIComponent(currentPath)}`
    };
  }
  if (authError) {
    return { action: "profile-error" };
  }
  const normalizedRole = role === "admin" ? "admin" : "student";
  if (Array.isArray(allowedRoles) && !allowedRoles.includes(normalizedRole)) {
    return {
      action: "redirect",
      to: normalizedRole === "admin" ? "/admin" : "/student"
    };
  }
  return { action: "allow", role: normalizedRole };
}

export function evaluateAdminPortalAccess(profile, portalMode = "student") {
  const resolvedRole = profile?.role === "admin" ? "admin" : "student";
  if (portalMode === "admin" && resolvedRole !== "admin") {
    if (profile?.requestedRole === "admin") {
      return {
        allowed: false,
        pendingActivationUid: profile.uid || "",
        errorMessage: `Staff account (${profile.email}) is pending activation because its Firestore role is still "student". Set role to "admin" in Firebase Console, then sign in again.`
      };
    }
    return {
      allowed: false,
      pendingActivationUid: "",
      errorMessage:
        "Access denied: This account has Student permissions. Only authorised NMIET administrator accounts can access the Administrator Console."
    };
  }
  return {
    allowed: true,
    resolvedRole,
    pendingActivationUid: "",
    errorMessage: ""
  };
}
