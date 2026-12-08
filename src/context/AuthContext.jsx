import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../services/firebase.js";
import { fetchUserProfile, logoutUser } from "../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadProfile = async (firebaseUser) => {
    if (!firebaseUser) {
      setProfile(null);
      setAuthError(null);
      return null;
    }
    setAuthError(null);
    try {
      const userProfile = await fetchUserProfile(firebaseUser.uid);
      setProfile(
        userProfile || {
          uid: firebaseUser.uid,
          name:
            firebaseUser.displayName ||
            firebaseUser.email?.split("@")[0] ||
            "NMIET User",
          email: firebaseUser.email || "",
          role: "student",
          department: null
        }
      );
      setAuthError(null);
      return userProfile;
    } catch (err) {
      setProfile(null);
      setAuthError(err?.message || "Failed to load user profile.");
      return null;
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return () => {};
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setUser(firebaseUser);
      if (firebaseUser) {
        await loadProfile(firebaseUser);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user);
    }
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    setProfile(null);
    setAuthError(null);
  };

  const role = profile?.role === "admin" ? "admin" : "student";

  const value = {
    user,
    profile,
    role,
    isAdmin: Boolean(user && role === "admin"),
    isStudent: Boolean(user && role !== "admin"),
    loading,
    authError,
    isFirebaseConfigured,
    refreshProfile,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
