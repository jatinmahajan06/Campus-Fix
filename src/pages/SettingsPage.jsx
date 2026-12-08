import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  ShieldCheck,
  User
} from "lucide-react";
import { PortalLayout } from "../components/layout/PortalLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import {
  sendResetPassword,
  updateOwnProfile
} from "../services/authService.js";

export function SettingsPage() {
  const { user, profile, role, isAdmin, refreshProfile } = useAuth();

  const [name, setName] = useState(profile?.name || user?.displayName || "");
  const [department, setDepartment] = useState(profile?.department || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  useEffect(() => {
    setName(profile?.name || user?.displayName || "");
    setDepartment(profile?.department || "");
  }, [profile, user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    if (name.trim().length < 1) {
      setProfileErr("Name cannot be empty.");
      return;
    }
    setSavingProfile(true);
    try {
      await updateOwnProfile({ uid: user.uid, name, department });
      await refreshProfile();
      setProfileMsg("Account profile updated successfully.");
    } catch (err) {
      setProfileErr(err?.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setProfileMsg("");
    setProfileErr("");
    try {
      await sendResetPassword(user.email);
      setProfileMsg(`Password reset email sent to ${user.email}.`);
    } catch (err) {
      setProfileErr(err?.message || "Failed to send password reset email.");
    }
  };

  return (
    <PortalLayout
      title="Profile & Account Settings"
      subtitle="Manage your personal CampusFix profile, division, and security settings"
      actions={
        isAdmin ? (
          <Link to="/admin/locations" className="cf-btn-secondary text-xs">
            <MapPin className="h-3.5 w-3.5" />
            Locations & QR Codes
          </Link>
        ) : null
      }
    >
      <div className="space-y-6 max-w-3xl">
        <div className="cf-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2.5">
              <User className="h-5 w-5 text-navy-900" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Account Profile
                </h2>
                <p className="text-xs text-slate-500">
                  Signed in as {user?.email}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                isAdmin
                  ? "bg-teal-50 text-teal-800 border-teal-200"
                  : "bg-brand-50 text-brand-700 border-brand-100"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Role: {role === "admin" ? "Administrator" : "Student"}
            </span>
          </div>

          {profileMsg ? (
            <div role="status" className="rounded-[3px] bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{profileMsg}</span>
            </div>
          ) : null}

          {profileErr ? (
            <div role="alert" className="rounded-[3px] bg-red-50 border border-red-200 p-3 flex items-center gap-2 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{profileErr}</span>
            </div>
          ) : null}

          <form onSubmit={handleSaveProfile} className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="cf-label">
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                maxLength={120}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="cf-input"
              />
            </div>

            <div>
              <label htmlFor="prof-dept" className="cf-label">
                {isAdmin ? "Administrative Division" : "Academic Department"}
              </label>
              <input
                id="prof-dept"
                type="text"
                maxLength={120}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder={
                  isAdmin
                    ? "e.g. Campus Maintenance Office"
                    : "e.g. Computer Engineering"
                }
                className="cf-input"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handlePasswordReset}
                className="cf-btn-secondary text-xs"
              >
                Send Password Reset Email
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="cf-btn-primary"
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Profile Changes"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </PortalLayout>
  );
}
