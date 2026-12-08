import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Download,
  Inbox,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X
} from "lucide-react";
import { PortalLayout } from "../components/layout/PortalLayout.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { PaginationControls } from "../components/ui/PaginationControls.jsx";
import {
  AiSourceBadge,
  PriorityBadge,
  StatusBadge,
  WingBadge
} from "../components/ui/Badges.jsx";
import { paginateItems } from "../utils/pagination.js";
import {
  CATEGORIES,
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  PRIORITIES,
  SEVERITIES,
  WINGS
} from "../constants/campus.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  subscribeAllComplaints,
  updateComplaintByAdmin
} from "../services/complaintService.js";
import { fetchCampusLocations } from "../services/locationService.js";
import { exportComplaintsToCsv } from "../utils/csvExport.js";
import { evaluateComplaintSla } from "../utils/analytics.js";
import { formatDurationHours, formatShortDate } from "../utils/formatters.js";

export function AdminComplaintsPage() {
  const { user, profile } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [wingFilter, setWingFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  // Quick Edit Drawer State
  const [selected, setSelected] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [drawerError, setDrawerError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeAllComplaints(
      (rows) => {
        setComplaints(rows);
        setError("");
        setLoading(false);
      },
      (err) => {
        setError(err?.message || "Unable to load campus complaints.");
        setLoading(false);
      }
    );
    fetchCampusLocations().then(setLocations).catch(() => {});
    return () => unsub();
  }, []);

  const filteredLocations = useMemo(() => {
    if (!wingFilter) return locations;
    return locations.filter((l) => l.wing === wingFilter);
  }, [locations, wingFilter]);

  const filteredComplaints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (wingFilter && c.wing !== wingFilter) return false;
      if (locationFilter && c.locationId !== locationFilter) return false;
      if (categoryFilter && c.category !== categoryFilter) return false;
      if (priorityFilter && c.priority !== priorityFilter) return false;
      if (statusFilter && c.status !== statusFilter) return false;
      if (q) {
        const hay = `${c.ticketCode} ${c.title} ${c.description} ${c.userName} ${c.userEmail} ${c.locationName} ${c.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    complaints,
    search,
    wingFilter,
    locationFilter,
    categoryFilter,
    priorityFilter,
    statusFilter
  ]);

  const paginated = useMemo(
    () => paginateItems(filteredComplaints, page, 15),
    [filteredComplaints, page]
  );

  useEffect(() => {
    setPage(1);
  }, [search, wingFilter, locationFilter, categoryFilter, priorityFilter, statusFilter]);

  useEffect(() => {
    if (!selected) return () => {};
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !saving) {
        setSelected(null);
        setDrawerError("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, saving]);

  const resetFilters = () => {
    setSearch("");
    setWingFilter("");
    setLocationFilter("");
    setCategoryFilter("");
    setPriorityFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const openQuickDrawer = (c) => {
    setSelected(c);
    setEditForm({
      status: c.status,
      department: c.department,
      assignedTo: c.assignedTo || "",
      priority: c.priority,
      severity: c.severity,
      category: c.category,
      resolutionNote: c.resolutionNote || "",
      note: ""
    });
    setDrawerError("");
    setFeedback("");
  };

  const closeQuickDrawer = () => {
    if (saving) return;
    setSelected(null);
    setDrawerError("");
  };

  const handleSaveQuickUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setDrawerError("");
    try {
      await updateComplaintByAdmin({
        complaint: selected,
        adminUser: user,
        adminProfile: profile,
        updates: {
          status: editForm.status,
          department: editForm.department,
          assignedTo: editForm.assignedTo,
          priority: editForm.priority,
          severity: editForm.severity,
          category: editForm.category,
          resolutionNote: editForm.resolutionNote
        },
        note: editForm.note
      });
      setFeedback(`Updated ${selected.ticketCode} successfully.`);
      setSelected(null);
      setDrawerError("");
    } catch (err) {
      setDrawerError(err?.message || "Failed to update complaint.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalLayout
      title="Complaint Management"
      subtitle="Search, filter, triage, assign departments, and update campus tickets"
      actions={
        <button
          type="button"
          disabled={filteredComplaints.length === 0}
          onClick={() => exportComplaintsToCsv(filteredComplaints)}
          className="cf-btn-secondary"
        >
          <Download className="h-4 w-4" />
          Export CSV ({filteredComplaints.length})
        </button>
      }
    >
      <div className="space-y-5">
        {error ? (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {feedback ? (
          <div role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        ) : null}

        {/* Filters */}
        <div className="cf-card p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search campus complaints"
                placeholder="Search by ticket code, issue, student, location, or department..."
                className="cf-input pl-9"
              />
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="cf-btn-secondary shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={wingFilter}
              onChange={(e) => {
                setWingFilter(e.target.value);
                setLocationFilter("");
              }}
              className="cf-input"
              aria-label="Filter by wing"
            >
              <option value="">All Wings</option>
              {WINGS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="cf-input"
              aria-label="Filter by location"
            >
              <option value="">All Locations</option>
              {filteredLocations.map((loc) => (
                <option key={loc.locationId} value={loc.locationId}>
                  {loc.locationName}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="cf-input"
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="cf-input"
              aria-label="Filter by priority"
            >
              <option value="">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="cf-input"
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="cf-card p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading campus complaints...
          </div>
        ) : filteredComplaints.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No complaints match current filters"
            description="Try clearing search keywords or filter selections."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="cf-btn-secondary"
              >
                Show All Complaints
              </button>
            }
          />
        ) : (
          <div className="cf-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Ticket</th>
                    <th className="px-4 py-3">Complaint & Reporter</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Category & AI</th>
                    <th className="px-4 py-3">Department / Assignee</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {paginated.items.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                        <div>{c.ticketCode}</div>
                        <div className="text-[11px] text-slate-500">
                          {formatShortDate(c.createdAt)}
                        </div>
                      </td>
                      <td className="px-4 py-3 min-w-[220px]">
                        <p className="font-medium text-slate-900 line-clamp-1">
                          {c.title}
                        </p>
                        <p className="text-xs text-slate-500 line-clamp-1">
                          {c.userName} ({c.userEmail})
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <WingBadge wing={c.wing} />
                          <span className="text-xs text-slate-500">
                            {c.locationName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-xs font-medium text-slate-800">
                            {c.category}
                          </span>
                          <AiSourceBadge
                            source={c.aiAnalysis?.source}
                            overriddenByAdmin={c.aiAnalysis?.overriddenByAdmin}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-xs font-medium text-slate-800">
                          {c.department}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {c.assignedTo || "Unassigned"}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <PriorityBadge priority={c.priority} />
                          {(() => {
                            const sla = evaluateComplaintSla(c);
                            if (!sla.overdue) return null;
                            return (
                              <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
                                Overdue ({formatDurationHours(sla.ageHours)})
                              </span>
                            );
                          })()}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => openQuickDrawer(c)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-brand-600 px-2 py-1 rounded border border-slate-200 bg-white"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          Triage
                        </button>
                        <Link
                          to={`/complaints/${c.id}`}
                          className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                        >
                          Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls
              pagination={paginated}
              onPageChange={setPage}
              itemLabel="complaints"
            />
          </div>
        )}
      </div>

      {/* Quick Triage Slide-Over Drawer */}
      {selected ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="triage-drawer-title"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            className="fixed inset-0 bg-navy-950/40"
            aria-hidden="true"
            onClick={closeQuickDrawer}
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full shadow-elevated border-l border-slate-200 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {selected.ticketCode}
                </p>
                <h3
                  id="triage-drawer-title"
                  className="text-base font-semibold text-slate-900 line-clamp-1"
                >
                  {selected.title}
                </h3>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={closeQuickDrawer}
                aria-label="Close triage drawer"
                className="p-1.5 rounded text-slate-500 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSaveQuickUpdate}
              className="flex-1 overflow-y-auto p-6 space-y-4"
            >
              {drawerError ? (
                <div role="alert" className="rounded-md bg-red-50 border border-red-200 p-3 text-xs text-red-800">
                  {drawerError}
                </div>
              ) : null}

              <div className="rounded-md bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <p className="font-semibold text-slate-700">
                  {selected.wing} · {selected.locationName}
                </p>
                <p className="text-slate-600">{selected.description}</p>
              </div>

              {selected.aiAnalysis ? (
                <div className="rounded-md bg-brand-50/60 border border-brand-100 p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <AiSourceBadge
                      source={selected.aiAnalysis.source}
                      overriddenByAdmin={selected.aiAnalysis.overriddenByAdmin}
                    />
                    {selected.aiAnalysis.confidence !== undefined ? (
                      <span className="font-mono text-[11px] text-slate-600">
                        Confidence: {Math.round(selected.aiAnalysis.confidence * 100)}%
                      </span>
                    ) : null}
                  </div>
                  {selected.aiAnalysis.reason ? (
                    <p className="text-slate-700 leading-relaxed">
                      <span className="font-semibold text-navy-900">AI Reason:</span>{" "}
                      {selected.aiAnalysis.reason}
                    </p>
                  ) : null}
                  {selected.aiAnalysis.recommended_action ? (
                    <p className="text-slate-600 leading-relaxed">
                      <span className="font-semibold text-slate-800">
                        Suggested Action:
                      </span>{" "}
                      {selected.aiAnalysis.recommended_action}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label htmlFor="triage-status" className="cf-label">Status</label>
                <select
                  id="triage-status"
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, status: e.target.value }))
                  }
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
                <label htmlFor="triage-dept" className="cf-label">Maintenance Department</label>
                <select
                  id="triage-dept"
                  value={editForm.department}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, department: e.target.value }))
                  }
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
                <label htmlFor="triage-assigned" className="cf-label">Assigned Technician / Team</label>
                <input
                  id="triage-assigned"
                  type="text"
                  maxLength={120}
                  value={editForm.assignedTo}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, assignedTo: e.target.value }))
                  }
                  placeholder="e.g. NMIET IT Helpdesk"
                  className="cf-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="triage-priority" className="cf-label">Priority</label>
                  <select
                    id="triage-priority"
                    value={editForm.priority}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, priority: e.target.value }))
                    }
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
                  <label htmlFor="triage-severity" className="cf-label">Severity</label>
                  <select
                    id="triage-severity"
                    value={editForm.severity}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, severity: e.target.value }))
                    }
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
                <label htmlFor="triage-category" className="cf-label">Category Override</label>
                <select
                  id="triage-category"
                  value={editForm.category}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, category: e.target.value }))
                  }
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
                <label htmlFor="triage-res-note" className="cf-label">Resolution Summary Note</label>
                <textarea
                  id="triage-res-note"
                  rows={2}
                  maxLength={2000}
                  value={editForm.resolutionNote}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, resolutionNote: e.target.value }))
                  }
                  placeholder="Resolution summary visible to student..."
                  className="cf-input"
                />
              </div>

              <div>
                <label htmlFor="triage-note" className="cf-label">Status Timeline Note</label>
                <input
                  id="triage-note"
                  type="text"
                  maxLength={1000}
                  value={editForm.note}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, note: e.target.value }))
                  }
                  placeholder="Optional update log message..."
                  className="cf-input"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeQuickDrawer}
                  className="cf-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cf-btn-primary"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Update"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </PortalLayout>
  );
}
