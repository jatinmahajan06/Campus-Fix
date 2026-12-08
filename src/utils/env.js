/**
 * Shared environment variable normalization and Firebase configuration validators
 * used across both Vite client services and serverless API handlers.
 */

export function normalizeEnvValue(val, keyName = "") {
  if (typeof val !== "string") return "";
  let cleaned = val.trim();
  if (keyName && cleaned.startsWith(`${keyName}=`)) {
    cleaned = cleaned.slice(keyName.length + 1).trim();
  }
  return cleaned.replace(/^['"]+|['"]+$/g, "").trim();
}

export function isPlaceholderEnvValue(val) {
  if (typeof val !== "string") return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return /^(your[_\s-]|replace[_\s-]|enter[_\s-]|<.*>)/i.test(trimmed);
}

export function getFirebaseConfigErrors(config = {}) {
  const errors = [];
  const apiKey = normalizeEnvValue(config.apiKey, "VITE_FIREBASE_API_KEY");
  const authDomain = normalizeEnvValue(
    config.authDomain,
    "VITE_FIREBASE_AUTH_DOMAIN"
  );
  const projectId = normalizeEnvValue(
    config.projectId,
    "VITE_FIREBASE_PROJECT_ID"
  );
  const appId = normalizeEnvValue(config.appId, "VITE_FIREBASE_APP_ID");

  if (isPlaceholderEnvValue(apiKey) || /\s/.test(apiKey) || apiKey.length < 20) {
    errors.push("VITE_FIREBASE_API_KEY");
  }
  if (
    isPlaceholderEnvValue(authDomain) ||
    /\s/.test(authDomain) ||
    !authDomain.includes(".")
  ) {
    errors.push("VITE_FIREBASE_AUTH_DOMAIN");
  }
  if (
    isPlaceholderEnvValue(projectId) ||
    !/^[a-z][a-z0-9-]{3,}$/.test(projectId)
  ) {
    errors.push("VITE_FIREBASE_PROJECT_ID");
  }
  if (
    isPlaceholderEnvValue(appId) ||
    /\s/.test(appId) ||
    !/^\d+:\d+:(web|ios|android):[a-zA-Z0-9]+$/.test(appId)
  ) {
    errors.push("VITE_FIREBASE_APP_ID");
  }

  return errors;
}

export function isValidFirebaseConfig(config = {}) {
  return getFirebaseConfigErrors(config).length === 0;
}
