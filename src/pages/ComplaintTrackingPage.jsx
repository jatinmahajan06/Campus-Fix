import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardList,
  Loader2,
  PlusCircle,
  Search
} from "lucide-react";
import { PortalLayout } from "../components/layout/PortalLayout.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { PaginationControls } from "../components/ui/PaginationControls.jsx";
import {
  PriorityBadge,
  StatusBadge,
  WingBadge
} from "../components/ui/Badges.jsx";
import { paginateItems } from "../utils/pagination.js";
import {
  CATEGORIES,
  COMPLAINT_STATUSES,
  WINGS
} from "../constants/campus.js";
import { useAuth } from "../context/AuthContext.jsx";
import { subscribeStudentComplaints } from "../services/complaintService.js";
import { formatDateTime } from "../utils/formatters.js";

const PIPELINE_STEPS = ["Pending", "Under Review", "In Progress", "Resolved"];

export function ComplaintTrackingPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [wingFilter, setWingFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!user?.uid) return () => {};
    setLoading(true);
    const unsub = subscribeStudentComplaints(
      user.uid,
      (rows) => {
        setComplaints(rows);
        setError("");
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Unable to load complaint tracking records.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user?.uid]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (wingFilter && c.wing !== wingFilter) return false;
      if (categoryFilter && c.category !== categoryFilter) return false;
      if (q) {
        const hay = `${c.ticketCode} ${c.title} ${c.locationName} ${c.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, search, statusFilter, wingFilter, categoryFilter]);

  const paginated = useMemo(
    () => paginateItems(filtered, page, 10),
    [filtered, page]
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, wingFilter, categoryFilter]);

  return (
    <PortalLayout
      title="Complaint Tracking"
      subtitle="Live progress tracking across all complaints submitted by your account"
      actions={
        <Link to="/student/report" className="cf-btn-primary">
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          New Complaint
        </Link>
      }
    >
      <div className="space-y-6">
        {error ? (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {/* Filter Bar */}
        <div className="cf-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search your submitted complaints"
              placeholder="Search ticket ID, title, or location..."
              className="cf-input pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="cf-input"
          >
            <option value="">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={wingFilter}
            onChange={(e) => setWingFilter(e.target.value)}
            aria-label="Filter by wing"
            className="cf-input"
          >
            <option value="">All Wings</option>
            {WINGS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="cf-input"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Tracking List */}
        {loading ? (
          <div role="status" aria-live="polite" className="cf-card p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading complaint tracking records...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={
              complaints.length === 0
                ? "No complaints to track yet"
                : "No matching complaints"
            }
            description={
              complaints.length === 0
                ? "Submit an issue report to follow each maintenance step in real time."
                : "Adjust your search query or filters to see your records."
            }
            action={
              complaints.length === 0 ? (
                <Link to="/student/report" className="cf-btn-primary">
                  Report an Issue
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("");
                    setWingFilter("");
                    setCategoryFilter("");
                  }}
                  className="cf-btn-secondary"
                >
                  Clear Filters
                </button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {paginated.items.map((c) => {
              const currentStepIndex = Math.max(
                0,
                PIPELINE_STEPS.indexOf(c.status)
              );
              return (
                <div key={c.id} className="cf-card p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {c.ticketCode}
                        </span>
                        <WingBadge wing={c.wing} />
                        <span className="text-xs text-slate-500">
                          {c.locationName}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {c.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                      <Link
                        to={`/complaints/${c.id}`}
                        className="cf-btn-secondary py-1.5 px-3 text-xs"
                      >
                        Open Timeline
                      </Link>
                    </div>
                  </div>

                  {/* Progress Stepper */}
                  <div
                    role="progressbar"
                    aria-label={`Complaint status progress: ${c.status}`}
                    aria-valuemin={1}
                    aria-valuemax={PIPELINE_STEPS.length}
                    aria-valuenow={currentStepIndex + 1}
                    className="grid grid-cols-4 gap-2 pt-1"
                  >
                    {PIPELINE_STEPS.map((step, idx) => {
                      const reached = idx <= currentStepIndex;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              reached ? "bg-teal-600" : "bg-slate-200"
                            }`}
                          />
                          <p
                            className={`text-[11px] font-medium ${
                              reached ? "text-slate-900" : "text-slate-500"
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                    <span>
                      Category: <strong className="text-slate-700">{c.category}</strong> ·
                      Dept: <strong className="text-slate-700">{c.department}</strong>
                    </span>
                    <span>Submitted {formatDateTime(c.createdAt)}</span>
                  </div>
                </div>
              );
            })}
            <div className="cf-card overflow-hidden">
              <PaginationControls
                pagination={paginated}
                onPageChange={setPage}
                itemLabel="complaints"
              />
            </div>
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
