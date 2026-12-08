import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertOctagon,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  Monitor
} from "lucide-react";
import { PortalLayout } from "../components/layout/PortalLayout.jsx";
import { KpiCard } from "../components/ui/KpiCard.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { PriorityBadge, StatusBadge, WingBadge } from "../components/ui/Badges.jsx";
import { CATEGORIES, DEPARTMENTS, PRIORITIES } from "../constants/campus.js";
import { subscribeAllComplaints } from "../services/complaintService.js";
import {
  computeLocationHotspots,
  evaluateComplaintSla
} from "../utils/analytics.js";
import {
  formatDurationHours,
  formatShortDate,
  isPendingStatus
} from "../utils/formatters.js";

export function AdminDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeAllComplaints(
      (rows) => {
        setComplaints(rows);
        setLoading(false);
        setError("");
      },
      (err) => {
        setError(err?.message || "Failed to load campus complaints.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const stats = useMemo(() => {
    const total = complaints.length;
    const unresolved = complaints.filter((c) => c.status !== "Resolved");
    const criticalUnresolved = unresolved.filter(
      (c) => c.priority === "Critical"
    ).length;
    const highUnresolved = unresolved.filter((c) => c.priority === "High").length;
    const highCriticalUnresolved = criticalUnresolved + highUnresolved;
    const overdueCount = unresolved.filter(
      (c) => evaluateComplaintSla(c).overdue
    ).length;
    const pending = complaints.filter((c) => isPendingStatus(c.status)).length;
    const resolved = complaints.filter((c) => c.status === "Resolved").length;

    const aWing = complaints.filter((c) => c.wing === "A Wing").length;
    const bWing = complaints.filter((c) => c.wing === "B Wing").length;
    const cWing = complaints.filter((c) => c.wing === "C Wing").length;
    const compLabs = complaints.filter(
      (c) => c.locationType === "Computer Laboratories"
    ).length;
    const library = complaints.filter((c) => c.locationType === "Library").length;
    const topHotspot = computeLocationHotspots(complaints)[0] || null;

    const byCategory = CATEGORIES.map((cat) => ({
      name: cat,
      count: complaints.filter((c) => c.category === cat).length
    })).filter((x) => x.count > 0 || total === 0);

    const byPriority = PRIORITIES.map((p) => ({
      name: p,
      count: complaints.filter((c) => c.priority === p).length
    }));

    const byDepartment = DEPARTMENTS.map((dept) => {
      const items = complaints.filter((c) => c.department === dept);
      const deptResolved = items.filter((c) => c.status === "Resolved").length;
      return {
        name: dept,
        total: items.length,
        resolved: deptResolved,
        open: items.length - deptResolved
      };
    }).filter((d) => d.total > 0);

    const priorityQueue = complaints
      .filter((c) => c.status !== "Resolved")
      .sort((a, b) => {
        const order = { Critical: 0, High: 1, Medium: 2, Low: 3 };
        return (order[a.priority] ?? 4) - (order[b.priority] ?? 4);
      })
      .slice(0, 6);

    return {
      total,
      criticalUnresolved,
      highUnresolved,
      highCriticalUnresolved,
      overdueCount,
      pending,
      resolved,
      aWing,
      bWing,
      cWing,
      compLabs,
      library,
      topHotspot,
      byCategory,
      byPriority,
      byDepartment,
      priorityQueue
    };
  }, [complaints]);

  return (
    <PortalLayout
      title="Administrator Operations Overview"
      subtitle="Live NMIET Campus Maintenance Telemetry from Cloud Firestore"
      actions={
        <Link to="/admin/complaints" className="cf-btn-primary">
          <Inbox className="h-4 w-4" />
          Manage Queue
        </Link>
      }
    >
      <div className="space-y-6">
        {error ? (
          <div role="alert" className="rounded-md bg-red-50 border border-red-200 p-4 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {/* Primary KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Total Complaints"
            value={loading ? "—" : stats.total}
            subtext="All recorded NMIET tickets"
            icon={Inbox}
            tone="neutral"
          />
          <KpiCard
            label="High & Critical Unresolved"
            value={loading ? "—" : stats.highCriticalUnresolved}
            subtext={
              loading
                ? "Calculating active risk..."
                : `${stats.criticalUnresolved} Critical · ${stats.highUnresolved} High active`
            }
            icon={AlertOctagon}
            tone="red"
          />
          <KpiCard
            label="Overdue / Pending Queue"
            value={loading ? "—" : `${stats.overdueCount} / ${stats.pending}`}
            subtext="SLA overdue · Pending & review"
            icon={Clock}
            tone="amber"
          />
          <KpiCard
            label="Resolved"
            value={loading ? "—" : stats.resolved}
            subtext="Closed maintenance tickets"
            icon={CheckCircle2}
            tone="teal"
          />
        </div>

        {/* NMIET Wing & Facility Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="cf-card p-4">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                A Wing
              </span>
              <Building2 className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-900 tabular-nums">
              {loading ? "—" : stats.aWing}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Complaints logged</p>
          </div>

          <div className="cf-card p-4">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                B Wing
              </span>
              <Building2 className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-900 tabular-nums">
              {loading ? "—" : stats.bWing}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Complaints logged</p>
          </div>

          <div className="cf-card p-4">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                C Wing
              </span>
              <Building2 className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-900 tabular-nums">
              {loading ? "—" : stats.cWing}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Complaints logged</p>
          </div>

          <div className="cf-card p-4">
            <div className="flex items-center justify-between text-brand-600">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Computer Labs
              </span>
              <Monitor className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-900 tabular-nums">
              {loading ? "—" : stats.compLabs}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Across A, B & C Wings</p>
          </div>

          <div className="cf-card p-4 col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-teal-700">
              <span className="text-xs font-semibold uppercase tracking-wider">
                C Wing Library
              </span>
              <BookOpen className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-900 tabular-nums">
              {loading ? "—" : stats.library}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Library facility tickets</p>
          </div>
        </div>

        {/* Distribution Summaries */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Category Distribution */}
          <div className="cf-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Category Distribution
            </h2>
            {loading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              </div>
            ) : stats.total === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No complaint records in database yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {stats.byCategory.map((item) => {
                  const pct = Math.round((item.count / stats.total) * 100);
                  return (
                    <div key={item.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700 font-medium truncate pr-2">
                          {item.name}
                        </span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-navy-800 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Priority Distribution */}
          <div className="cf-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Priority Distribution
            </h2>
            {loading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              </div>
            ) : stats.total === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No priority data recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {stats.byPriority.map((item) => {
                  const pct = Math.round((item.count / stats.total) * 100);
                  const barColors = {
                    Critical: "bg-red-600",
                    High: "bg-orange-500",
                    Medium: "bg-amber-500",
                    Low: "bg-slate-400"
                  };
                  return (
                    <div key={item.name} className="space-y-1">
                      <div className="flex justify-between text-xs items-center">
                        <PriorityBadge priority={item.name} />
                        <span className="font-mono text-slate-600 tabular-nums">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColors[item.name]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Department Performance */}
          <div className="cf-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Department Performance
              </h2>
              <Link
                to="/admin/analytics"
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                Full analytics
              </Link>
            </div>
            {loading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              </div>
            ) : stats.byDepartment.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Department metrics populate as complaints are routed.
              </p>
            ) : (
              <div className="space-y-3">
                {stats.byDepartment.map((dept) => {
                  const rate = Math.round((dept.resolved / dept.total) * 100);
                  return (
                    <div
                      key={dept.name}
                      className="p-3 rounded-md bg-slate-50 border border-slate-200 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-800 truncate">
                          {dept.name}
                        </span>
                        <span className="font-mono text-teal-700 font-semibold">
                          {rate}% resolved
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {dept.resolved} resolved · {dept.open} active of {dept.total}{" "}
                        total
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Operational Intelligence Banner */}
        {!loading && (stats.overdueCount > 0 || stats.topHotspot) ? (
          <div className="cf-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              {stats.overdueCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-red-700 font-semibold">
                  <AlertOctagon className="h-4 w-4 shrink-0" />
                  {stats.overdueCount} unresolved{" "}
                  {stats.overdueCount === 1 ? "ticket exceeds" : "tickets exceed"}{" "}
                  SLA target window
                </span>
              ) : null}
              {stats.topHotspot ? (
                <span className="text-slate-600">
                  Highest-volume zone:{" "}
                  <strong className="text-navy-900">
                    {stats.topHotspot.locationName}
                  </strong>{" "}
                  ({stats.topHotspot.unresolved} open / {stats.topHotspot.total}{" "}
                  total)
                </span>
              ) : null}
            </div>
            <Link
              to="/admin/analytics"
              className="text-xs font-semibold text-brand-600 hover:underline shrink-0"
            >
              Inspect Hotspots &amp; SLA Analytics →
            </Link>
          </div>
        ) : null}

        {/* Active Priority Queue */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Active Triage Queue (Highest Priority First)
            </h2>
            <Link
              to="/admin/complaints"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              Open full queue
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="cf-card p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Syncing triage queue...
            </div>
          ) : stats.priorityQueue.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No active unresolved complaints"
              description="All submitted complaints have been resolved, or no tickets have been filed yet."
            />
          ) : (
            <div className="cf-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Ticket</th>
                      <th className="px-4 py-3">Issue & Reporter</th>
                      <th className="px-4 py-3">Wing / Location</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {stats.priorityQueue.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition">
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {c.ticketCode}
                        </td>
                        <td className="px-4 py-3 min-w-[210px]">
                          <p className="font-medium text-slate-900 line-clamp-1">
                            {c.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {c.userName} · {formatShortDate(c.createdAt)}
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
                        <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                          {c.department}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <PriorityBadge priority={c.priority} />
                            {(() => {
                              const sla = evaluateComplaintSla(c);
                              if (!sla.overdue) return null;
                              return (
                                <span className="text-[10px] font-semibold text-red-700">
                                  Overdue · {formatDurationHours(sla.ageHours)}
                                </span>
                              );
                            })()}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Link
                            to={`/complaints/${c.id}`}
                            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                          >
                            Review & Assign
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </PortalLayout>
  );
}
