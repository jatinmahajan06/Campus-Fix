import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "./firebase.js";

const PENDING_PORTAL_KEY = "campusfix_pending_portal";

function assertFirebaseReady() {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error(
      "Firebase environment configuration is missing. Please configure VITE_FIREBASE_* variables."
    );
  }
}

export async function fetchUserProfile(uid) {
  assertFirebaseReady();
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

async function ensureUserProfile(firebaseUser, fallbackEmail = "") {
  let profile = await fetchUserProfile(firebaseUser.uid);
  if (!profile) {
    const email = firebaseUser.email || fallbackEmail;
    profile = {
      uid: firebaseUser.uid,
      name:
        firebaseUser.displayName ||
        email.split("@")[0] ||
        "NMIET Student",
      email,
      role: "student",
      department: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    await setDoc(doc(db, "users", firebaseUser.uid), profile);
  }
  return profile;
}

export async function registerStudent({
  name,
  email,
  password,
  department = "",
  requestedRole = "student"
}) {
  assertFirebaseReady();
  const trimmedName = name.trim().slice(0, 120);
  const trimmedEmail = email.trim().toLowerCase().slice(0, 254);
  const trimmedDept = department.trim().slice(0, 120) || null;
  const normalizedRequestedRole =
    requestedRole === "admin" ? "admin" : "student";

  const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
  await updateProfile(cred.user, { displayName: trimmedName });

  const profilePayload = {
    uid: cred.user.uid,
    name: trimmedName,
    email: trimmedEmail,
    role: "student",
    requestedRole: normalizedRequestedRole,
    department: trimmedDept,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  await setDoc(doc(db, "users", cred.user.uid), profilePayload);
  return { ...profilePayload, id: cred.user.uid };
}

export async function loginWithEmail({ email, password }) {
  assertFirebaseReady();
  const normalizedEmail = email.trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  const profile = await ensureUserProfile(cred.user, normalizedEmail);
  return { user: cred.user, profile };
}

export async function loginWithGoogle(portalMode = "student") {
  assertFirebaseReady();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  try {
    const cred = await signInWithPopup(auth, provider);
    const profile = await ensureUserProfile(cred.user);
    return { user: cred.user, profile, redirecting: false };
  } catch (err) {
    if (
      err?.code === "auth/popup-blocked" ||
      err?.code === "auth/operation-not-supported-in-this-environment"
    ) {
      sessionStorage.setItem(PENDING_PORTAL_KEY, portalMode);
      await signInWithRedirect(auth, provider);
      return { redirecting: true };
    }
    throw err;
  }
}

export async function completeGoogleRedirectIfPending() {
  if (!isFirebaseConfigured || !auth || !db) return null;
  const result = await getRedirectResult(auth);
  const pendingPortal = sessionStorage.getItem(PENDING_PORTAL_KEY);
  if (!result?.user) {
    return null;
  }
  sessionStorage.removeItem(PENDING_PORTAL_KEY);
  const profile = await ensureUserProfile(result.user);
  return { user: result.user, profile, pendingPortal };
}

export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}

export async function sendResetPassword(email) {
  assertFirebaseReady();
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function updateOwnProfile({ uid, name, department }) {
  assertFirebaseReady();
  const cleanName = name.trim().slice(0, 120);
  const cleanDept = department?.trim().slice(0, 120) || null;
  await updateDoc(doc(db, "users", uid), {
    name: cleanName,
    department: cleanDept,
    updatedAt: serverTimestamp()
  });
  if (auth.currentUser && auth.currentUser.uid === uid) {
    await updateProfile(auth.currentUser, { displayName: cleanName });
  }
}

export function mapAuthErrorMessage(error) {
  const code = error?.code || "";
  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists. Please sign in instead.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. Please verify your credentials.";
    case "auth/weak-password":
      return "Password must be at least 6 characters long.";
    case "auth/too-many-requests":
      return "Too many login attempts. Please wait a moment and try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in popup. Please allow popups for localhost or sign in using Email & Password.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completing authentication.";
    case "auth/unauthorized-domain":
      return "This domain is not yet authorized in Firebase Authentication settings.";
    default:
      return error?.message || "Authentication failed. Please try again.";
  }
}
