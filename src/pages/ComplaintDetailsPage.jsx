import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
  Wrench
} from "lucide-react";
import { PortalLayout } from "../components/layout/PortalLayout.jsx";
import {
  AiSourceBadge,
  PriorityBadge,
  StatusBadge,
  WingBadge
} from "../components/ui/Badges.jsx";
import {
  CATEGORIES,
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  PRIORITIES,
  SEVERITIES
} from "../constants/campus.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  subscribeComplaintDetail,
  updateComplaintByAdmin
} from "../services/complaintService.js";
import { validateImageFile } from "../services/storageService.js";
import { evaluateComplaintSla } from "../utils/analytics.js";
import {
  calculateResolutionHours,
  formatDateTime,
  formatDurationHours
} from "../utils/formatters.js";

export function ComplaintDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user, profile, isAdmin } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Admin management form state
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [severity, setSeverity] = useState("");
  const [department, setDepartment] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [resolutionNote, setResolutionNote] = useState("");
  const [updateNote, setUpdateNote] = useState("");
  const [resolutionFile, setResolutionFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const justSubmitted = searchParams.get("submitted") === "1";

  useEffect(() => {
    if (!user?.uid) return () => {};
    setLoading(true);
    const unsub = subscribeComplaintDetail(
      id,
      { userId: user.uid, isAdmin },
      (docData) => {
        setComplaint(docData);
        if (docData) {
          setStatus(docData.status || "Pending");
          setCategory(docData.category || "Other");
          setPriority(docData.priority || "Medium");
          setSeverity(docData.severity || "Medium");
          setDepartment(docData.department || DEPARTMENTS[0]);
          setAssignedTo(docData.assignedTo || "");
          setResolutionNote(docData.resolutionNote || "");
        }
        setLoading(false);
      },
      (histRows) => {
        setHistory(histRows);
      },
      (err) => {
        setError(
          err?.message ||
            "You do not have permission to view this complaint or it could not be loaded."
        );
        setLoading(false);
      }
    );

    return () => unsub();
  }, [id, user?.uid, isAdmin]);

  const handleResolutionFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      setError(check.error);
      e.target.value = "";
      return;
    }
    setResolutionFile(file);
    setError("");
  };

  const handleAdminSave = async (e) => {
    e.preventDefault();
    if (!isAdmin || !complaint) return;
    setSaving(true);
    setError("");
    setSaveMessage("");
    try {
      await updateComplaintByAdmin({
        complaint,
        adminUser: user,
        adminProfile: profile,
        updates: {
          status,
          category,
          priority,
          severity,
          department,
          assignedTo,
          resolutionNote
        },
        note: updateNote,
        resolutionFile
      });
      setUpdateNote("");
      setResolutionFile(null);
      setSaveMessage("Complaint record and status history updated.");
    } catch (err) {
      setError(err?.message || "Failed to update complaint.");
    } finally {
      setSaving(false);
    }
  };

  const backLink = isAdmin ? "/admin/complaints" : "/student/tracking";

  if (loading) {
    return (
      <PortalLayout title="Complaint Details" subtitle="Loading ticket record">
        <div role="status" aria-live="polite" className="cf-card p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading complaint dossier...
        </div>
      </PortalLayout>
    );
  }

  if (!complaint) {
    return (
      <PortalLayout title="Complaint Not Found" subtitle="Access or record lookup">
        <div className="cf-card p-8 max-w-xl mx-auto text-center space-y-3">
          <ShieldAlert className="h-8 w-8 text-red-600 mx-auto" />
          <h2 className="text-base font-semibold text-slate-900">
            Complaint record unavailable
          </h2>
          <p className="text-sm text-slate-600">
            {error ||
              "This complaint does not exist or is restricted to its creator and campus administrators."}
          </p>
          <div className="pt-2">
            <Link to={backLink} className="cf-btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Return to Portal
            </Link>
          </div>
        </div>
      </PortalLayout>
    );
  }

  if (!isAdmin && complaint.userId !== user?.uid) {
    return (
      <PortalLayout title="Access Restricted" subtitle="Student Ownership Enforcement">
        <div className="cf-card p-8 max-w-xl mx-auto text-center space-y-3">
          <ShieldAlert className="h-8 w-8 text-red-600 mx-auto" />
          <h2 className="text-base font-semibold text-slate-900">
            Private Complaint Access Denied
          </h2>
          <p className="text-sm text-slate-600">
            Students may only inspect complaints submitted under their own account.
          </p>
          <Link to="/student" className="cf-btn-secondary">
            Return to Student Dashboard
          </Link>
        </div>
      </PortalLayout>
    );
  }

  const resolutionHours = calculateResolutionHours(
    complaint.createdAt,
    complaint.resolvedAt
  );

  return (
    <PortalLayout
      title={complaint.ticketCode || complaint.id}
      subtitle={`${complaint.wing} · ${complaint.locationName}`}
      actions={
        <Link to={backLink} className="cf-btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
      }
    >
      <div className="space-y-6">
        {justSubmitted ? (
          <div role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Complaint submitted and logged ({complaint.ticketCode})
              </p>
              <p className="text-xs mt-0.5 text-emerald-800">
                Your report has been persisted to Firestore and classified for the
                maintenance team. You can track every status update below.
              </p>
            </div>
          </div>
        ) : null}

        {saveMessage ? (
          <div role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-2.5 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{saveMessage}</span>
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-sm text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Columns: Details + Evidence + Status Timeline */}
          <div className="lg:col-span-8 space-y-6">
            {/* Primary Ticket Card */}
            <div className="cf-card p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {complaint.ticketCode}
                    </span>
                    <WingBadge wing={complaint.wing} />
                    <StatusBadge status={complaint.status} />
                    <PriorityBadge priority={complaint.priority} />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {complaint.title}
                  </h2>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-lg p-4">
                <div>
                  <p className="text-slate-500 font-medium flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    Authoritative Location
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {complaint.locationName}
                  </p>
                  <p className="text-slate-500">
                    {complaint.wing} · {complaint.locationType}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500 font-medium flex items-center gap-1">
                    <Wrench className="h-3.5 w-3.5" />
                    Maintenance Department
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {complaint.department}
                  </p>
                  <p className="text-slate-500">
                    {complaint.assignedTo
                      ? `Assigned: ${complaint.assignedTo}`
                      : "Awaiting technician assignment"}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500 font-medium flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Timestamps
                  </p>
                  <p className="mt-1 text-slate-900">
                    <span className="font-semibold">Created:</span>{" "}
                    {formatDateTime(complaint.createdAt)}
                  </p>
                  <p className="text-slate-600">
                    {complaint.resolvedAt
                      ? `Resolved (${formatDurationHours(resolutionHours)})`
                      : `Updated: ${formatDateTime(complaint.updatedAt)}`}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Reported Issue Description
                </h3>
                <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                  {complaint.description}
                </p>
              </div>

              {complaint.resolutionNote ? (
                <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-1">
                    Administrator Resolution Notes
                  </h3>
                  <p className="text-sm text-emerald-950 whitespace-pre-line">
                    {complaint.resolutionNote}
                  </p>
                </div>
              ) : null}

              {(complaint.imageUrl || complaint.resolutionImageUrl) && (
                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  {complaint.imageUrl ? (
                    <div>
                      <p className="text-xs font-semibold text-slate-600 mb-2">
                        Before / Reported Evidence
                      </p>
                      <a
                        href={complaint.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-lg overflow-hidden border border-slate-200"
                      >
                        <img
                          src={complaint.imageUrl}
                          alt={`Reported evidence photograph for ${complaint.ticketCode}`}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-48 object-cover"
                        />
                      </a>
                    </div>
                  ) : null}

                  {complaint.resolutionImageUrl ? (
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 mb-2">
                        After / Resolution Photograph
                      </p>
                      <a
                        href={complaint.resolutionImageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-lg overflow-hidden border border-emerald-200"
                      >
                        <img
                          src={complaint.resolutionImageUrl}
                          alt={`After-repair photograph for ${complaint.ticketCode}`}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-48 object-cover"
                        />
                      </a>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {/* Status Timeline */}
            <div className="cf-card p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">
                Status & Audit Timeline
              </h3>
              {history.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Initial submission history recorded.
                </p>
              ) : (
                <ol className="relative border-l border-slate-200 ml-2.5 space-y-5">
                  {history.map((item) => (
                    <li key={item.id} className="ml-5">
                      <span className="absolute -left-2 mt-1 h-4 w-4 rounded-full bg-white border-2 border-navy-900" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={item.status} />
                          <span className="text-xs font-semibold text-slate-800">
                            {item.updatedByName}
                          </span>
                          <span className="text-[11px] uppercase tracking-wide text-slate-400">
                            ({item.updatedByRole})
                          </span>
                        </div>
                        <span className="text-xs text-slate-500">
                          {formatDateTime(item.timestamp)}
                        </span>
                      </div>
                      {item.note ? (
                        <p className="mt-1.5 text-sm text-slate-600">
                          {item.note}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          {/* Right 4 Columns: AI Analysis & Admin Action Console */}
          <div className="lg:col-span-4 space-y-6">
            {/* AI Analysis Summary */}
            <div className="cf-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  AI Triage Analysis
                </h3>
                <AiSourceBadge
                  source={complaint.aiAnalysis?.source}
                  overriddenByAdmin={complaint.aiAnalysis?.overriddenByAdmin}
                />
              </div>

              <dl className="space-y-3 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Category</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {complaint.category}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Priority / Severity</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {complaint.priority} / {complaint.severity}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Confidence</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {complaint.aiAnalysis?.confidence !== undefined
                      ? `${Math.round(complaint.aiAnalysis.confidence * 100)}%`
                      : "—"}
                  </dd>
                </div>
              </dl>

              {complaint.aiAnalysis?.summary ? (
                <div className="pt-3 border-t border-slate-100 text-xs space-y-1.5">
                  <p className="font-semibold text-slate-700">AI Summary</p>
                  <p className="text-slate-600 leading-relaxed">
                    {complaint.aiAnalysis.summary}
                  </p>
                </div>
              ) : null}

              {complaint.aiAnalysis?.reason ? (
                <div className="pt-3 border-t border-slate-100 text-xs space-y-1.5">
                  <p className="font-semibold text-navy-900">
                    Why AI Chose Category &amp; Priority
                  </p>
                  <p className="text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded p-2.5">
                    {complaint.aiAnalysis.reason}
                  </p>
                </div>
              ) : null}

              {complaint.aiAnalysis?.recommended_action ? (
                <div className="pt-3 border-t border-slate-100 text-xs space-y-1.5">
                  <p className="font-semibold text-slate-700">
                    Recommended Action
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    {complaint.aiAnalysis.recommended_action}
                  </p>
                </div>
              ) : null}

              {(() => {
                const sla = evaluateComplaintSla(complaint);
                if (!sla.overdue) return null;
                return (
                  <div className="pt-3 border-t border-slate-100 text-xs">
                    <div className="rounded bg-amber-50 border border-amber-200 px-2.5 py-2 text-amber-900">
                      <span className="font-semibold">SLA Alert:</span> Open{" "}
                      {formatDurationHours(sla.ageHours)} (exceeds{" "}
                      {sla.thresholdHours}h target for {complaint.priority}{" "}
                      priority).
                    </div>
                  </div>
                );
              })()}

              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                Submitted by{" "}
                <span className="font-medium text-slate-700">
                  {complaint.userName}
                </span>
              </div>
            </div>

            {/* Admin-only Override & Assignment Panel */}
            {isAdmin ? (
              <form
                onSubmit={handleAdminSave}
                className="cf-card p-5 space-y-4 border-navy-900/20"
              >
                <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                  <ShieldCheck className="h-4 w-4 text-teal-700" />
                  <h3 className="text-sm font-semibold text-navy-900">
                    Administrator Management
                  </h3>
                </div>

                <div>
                  <label className="cf-label" htmlFor="adm-status">
                    Resolution Status
                  </label>
                  <select
                    id="adm-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="cf-input"
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="cf-label" htmlFor="adm-dept">
                    Assigned Department
                  </label>
                  <select
                    id="adm-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="cf-input"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="cf-label" htmlFor="adm-assignee">
                    Assigned Staff / Technician
                  </label>
                  <div className="relative">
                    <UserCheck className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="adm-assignee"
                      type="text"
                      maxLength={120}
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                      placeholder="e.g. Campus Electrical Team"
                      className="cf-input pl-9"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="cf-label" htmlFor="adm-priority">
                      Priority
                    </label>
                    <select
                      id="adm-priority"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      className="cf-input"
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="cf-label" htmlFor="adm-severity">
                      Severity
                    </label>
                    <select
                      id="adm-severity"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                      className="cf-input"
                    >
                      {SEVERITIES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="cf-label" htmlFor="adm-category">
                    Category (Override AI if needed)
                  </label>
                  <select
                    id="adm-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="cf-input"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="cf-label" htmlFor="adm-res-note">
                    Resolution Summary Note
                  </label>
                  <textarea
                    id="adm-res-note"
                    rows={2}
                    maxLength={2000}
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder="Official resolution details visible to student..."
                    className="cf-input"
                  />
                </div>

                <div>
                  <label className="cf-label" htmlFor="adm-hist-note">
                    Timeline Update Comment
                  </label>
                  <input
                    id="adm-hist-note"
                    type="text"
                    maxLength={1000}
                    value={updateNote}
                    onChange={(e) => setUpdateNote(e.target.value)}
                    placeholder="Optional note appended to status timeline..."
                    className="cf-input"
                  />
                </div>

                <div>
                  <label className="cf-label">
                    After-Resolution Photo (Optional)
                  </label>
                  <label className="flex items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 cursor-pointer hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5 text-slate-500" />
                    <span className="truncate">
                      {resolutionFile
                        ? resolutionFile.name
                        : "Upload after-repair photo (JPG/PNG/WEBP)"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleResolutionFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="cf-btn-primary w-full py-2.5"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving Changes...
                    </>
                  ) : (
                    "Save Administrative Update"
                  )}
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
