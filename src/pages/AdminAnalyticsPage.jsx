import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  AlertOctagon,
  BarChart3,
  Clock,
  Loader2,
  MapPin,
  Wrench
} from "lucide-react";
import { PortalLayout } from "../components/layout/PortalLayout.jsx";
import { KpiCard } from "../components/ui/KpiCard.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { PriorityBadge, StatusBadge, WingBadge } from "../components/ui/Badges.jsx";
import {
  CATEGORIES,
  DEPARTMENTS,
  PRIORITIES,
  WINGS
} from "../constants/campus.js";
import { subscribeAllComplaints } from "../services/complaintService.js";
import {
  SLA_THRESHOLD_HOURS,
  buildRecurringPreventiveInsights,
  computeLocationHotspots,
  evaluateComplaintSla
} from "../utils/analytics.js";
import {
  calculateResolutionHours,
  formatDurationHours
} from "../utils/formatters.js";

const PRIORITY_COLORS = {
  Critical: "#DC2626",
  High: "#EA580C",
  Medium: "#D97706",
  Low: "#64748B"
};

export function AdminAnalyticsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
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
        setError(err?.message || "Unable to load analytics data.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const analytics = useMemo(() => {
    const total = complaints.length;
    const resolvedItems = complaints.filter((c) => c.status === "Resolved");

    const resolutionDurations = resolvedItems
      .map((c) => calculateResolutionHours(c.createdAt, c.resolvedAt))
      .filter((h) => h !== null);

    const avgResolutionHours =
      resolutionDurations.length > 0
        ? resolutionDurations.reduce((acc, v) => acc + v, 0) /
        resolutionDurations.length
        : null;

    const wingData = WINGS.map((wing) => {
      const items = complaints.filter((c) => c.wing === wing);
      const resolved = items.filter((c) => c.status === "Resolved").length;
      return {
        wing,
        Open: items.length - resolved,
        Resolved: resolved,
        Total: items.length
      };
    });

    const categoryData = CATEGORIES.map((category) => ({
      name:
        category.length > 22
          ? `${category.slice(0, 20)}…`
          : category,
      fullName: category,
      Count: complaints.filter((c) => c.category === category).length
    })).filter((d) => d.Count > 0);

    const priorityData = PRIORITIES.map((priority) => ({
      name: priority,
      Count: complaints.filter((c) => c.priority === priority).length
    }));

    const deptData = DEPARTMENTS.map((dept) => {
      const items = complaints.filter((c) => c.department === dept);
      const resItems = items.filter((c) => c.status === "Resolved");
      const durations = resItems
        .map((c) => calculateResolutionHours(c.createdAt, c.resolvedAt))
        .filter((h) => h !== null);
      const avgHrs =
        durations.length > 0
          ? durations.reduce((a, b) => a + b, 0) / durations.length
          : null;

      return {
        department: dept,
        total: items.length,
        resolved: resItems.length,
        open: items.length - resItems.length,
        avgHours: avgHrs
      };
    }).filter((d) => d.total > 0);

    // Recurring issue identification: group by wing + locationType + category
    const hotspotMap = new Map();
    for (const c of complaints) {
      const key = `${c.wing}::${c.locationType}::${c.category}`;
      const existing = hotspotMap.get(key) || {
        key,
        wing: c.wing,
        locationType: c.locationType,
        category: c.category,
        total: 0,
        unresolved: 0
      };
      existing.total += 1;
      if (c.status !== "Resolved") existing.unresolved += 1;
      hotspotMap.set(key, existing);
    }

    const recurringHotspots = Array.from(hotspotMap.values())
      .filter((h) => h.total >= 2)
      .sort((a, b) => b.total - a.total);

    const nowMs = Date.now();
    const highCriticalUnresolved = complaints.filter(
      (c) =>
        c.status !== "Resolved" &&
        (c.priority === "Critical" || c.priority === "High")
    ).length;

    const overdueTickets = complaints
      .map((c) => ({ complaint: c, sla: evaluateComplaintSla(c, nowMs) }))
      .filter((item) => item.sla.overdue)
      .sort((a, b) => b.sla.overdueByHours - a.sla.overdueByHours);

    const locationHotspots = computeLocationHotspots(complaints);
    const preventiveInsights = buildRecurringPreventiveInsights(complaints, nowMs);

    return {
      total,
      resolvedCount: resolvedItems.length,
      highCriticalUnresolved,
      overdueTickets,
      avgResolutionHours,
      wingData,
      categoryData,
      priorityData,
      deptData,
      locationHotspots,
      preventiveInsights,
      recurringHotspots
    };
  }, [complaints]);

  return (
    <PortalLayout
      title="Campus Maintenance Analytics"
      subtitle="Wing-wise insights, recurring issue hotspots, and resolution metrics derived strictly from Firestore"
    >
      {error ? (
        <div role="alert" className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {loading ? (
        <div role="status" aria-live="polite" className="cf-card p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Computing analytics from Firestore records...
        </div>
      ) : analytics.total === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics data available yet"
          description="Analytics charts and resolution-time benchmarks populate automatically from actual submitted campus complaints."
        />
      ) : (
        <div className="space-y-6">
          {/* Top Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Recorded Tickets"
              value={analytics.total}
              subtext={`${analytics.resolvedCount} resolved (${Math.round(
                (analytics.resolvedCount / analytics.total) * 100
              )}%)`}
              icon={BarChart3}
              tone="blue"
            />
            <KpiCard
              label="High & Critical Open"
              value={analytics.highCriticalUnresolved}
              subtext="Unresolved urgent infrastructure risks"
              icon={AlertOctagon}
              tone="red"
            />
            <KpiCard
              label="Overdue Tickets (SLA)"
              value={analytics.overdueTickets.length}
              subtext={`Targets: ${SLA_THRESHOLD_HOURS.Critical}h Crit · ${SLA_THRESHOLD_HOURS.High}h High`}
              icon={Clock}
              tone="amber"
            />
            <KpiCard
              label="Average Resolution Time"
              value={
                analytics.avgResolutionHours !== null
                  ? formatDurationHours(analytics.avgResolutionHours)
                  : "No resolved tickets"
              }
              subtext="Measured from createdAt to resolvedAt"
              icon={Clock}
              tone="teal"
            />
          </div>

          {/* Wing & Priority Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="cf-card p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Wing-Wise Complaint Breakdown
                </h2>
                <p className="text-xs text-slate-500">
                  Open vs Resolved tickets across A Wing, B Wing, and C Wing
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.wingData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="wing" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="Open" stackId="a" fill="#1D4ED8" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Resolved" stackId="a" fill="#0F766E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="cf-card p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Priority Distribution
                </h2>
                <p className="text-xs text-slate-500">
                  Severity urgency breakdown across active and closed reports
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.priorityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="Count" radius={[4, 4, 0, 0]}>
                      {analytics.priorityData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={PRIORITY_COLORS[entry.name] || "#0B1528"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Category Chart */}
          <div className="cf-card p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Complaints by Maintenance Category
              </h2>
              <p className="text-xs text-slate-500">
                Distribution across electrical, IT, laboratory equipment, library,
                and civil categories
              </p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.categoryData} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={165}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar dataKey="Count" fill="#0B1528" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recurring Hotspots & Department Table */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="cf-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-amber-700" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Recurring Issues &amp; Preventive Maintenance
                  </h2>
                  <p className="text-xs text-slate-500">
                    Evidence-backed preventive guidance (shown only when 2+ tickets recur)
                  </p>
                </div>
              </div>
              {analytics.preventiveInsights.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  Insufficient historical recurrence yet: no location has 2 or
                  more complaints in the same maintenance category.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.preventiveInsights.map((spot) => (
                    <div
                      key={spot.key}
                      className="p-3.5 rounded-md border border-amber-200 bg-amber-50/50 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <WingBadge wing={spot.wing} />
                            <span className="text-xs font-semibold text-slate-800">
                              {spot.locationName}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-navy-900">
                            {spot.category}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-amber-900 tabular-nums">
                            {spot.total} reports
                          </p>
                          <p className="text-[11px] text-amber-800">
                            {spot.unresolved} unresolved
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        <strong className="text-slate-900">Evidence:</strong>{" "}
                        {spot.evidenceSummary}
                        {spot.ticketCodes.length > 0
                          ? ` (${spot.ticketCodes.join(", ")})`
                          : ""}
                      </p>
                      <p className="text-xs text-teal-900 bg-teal-50/70 border border-teal-200 rounded px-2.5 py-1.5">
                        <strong>Preventive Recommendation:</strong>{" "}
                        {spot.recommendation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="cf-card p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Department Statistics & Resolution Time
                </h2>
                <p className="text-xs text-slate-500">
                  Workload and turnaround performance by assigned maintenance team
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                      <th className="py-2 pr-3">Department</th>
                      <th className="py-2 px-2 text-right">Total</th>
                      <th className="py-2 px-2 text-right">Open</th>
                      <th className="py-2 px-2 text-right">Resolved</th>
                      <th className="py-2 pl-2 text-right">Avg Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.deptData.map((d) => (
                      <tr key={d.department}>
                        <td className="py-2.5 pr-3 font-medium text-slate-800">
                          {d.department}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">
                          {d.total}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-amber-700">
                          {d.open}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-teal-700">
                          {d.resolved}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono text-slate-600">
                          {formatDurationHours(d.avgHours)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Location-Wise Hotspots & Overdue SLA Queue */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="cf-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-600" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Location-Wise Complaint Hotspots
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configured NMIET facilities ranked by open backlog and total reports
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                      <th className="py-2 pr-3">Location &amp; Wing</th>
                      <th className="py-2 px-2 text-right">Open</th>
                      <th className="py-2 px-2 text-right">Crit/High</th>
                      <th className="py-2 px-2 text-right">Total</th>
                      <th className="py-2 pl-2 text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.locationHotspots.map((loc) => (
                      <tr key={loc.key}>
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-slate-900">
                            {loc.locationName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {loc.wing} · {loc.locationType}
                          </p>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-amber-700">
                          {loc.unresolved}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-red-700">
                          {loc.criticalOrHighOpen}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-slate-800">
                          {loc.total}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono text-slate-500">
                          {loc.sharePct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="cf-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-red-600" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Overdue Unresolved Complaints
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tickets exceeding priority targets (Critical &gt; 12h, High &gt; 24h, Medium &gt; 72h, Low &gt; 7d)
                  </p>
                </div>
              </div>
              {analytics.overdueTickets.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No unresolved tickets currently exceed their priority turnaround target.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.overdueTickets.slice(0, 6).map(({ complaint: c, sla }) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-md border border-red-200 bg-red-50/40 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-slate-700">
                            {c.ticketCode}
                          </span>
                          <PriorityBadge priority={c.priority} />
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="text-xs font-medium text-slate-900 truncate">
                          {c.title}
                        </p>
                        <p className="text-[11px] text-red-800">
                          Open {formatDurationHours(sla.ageHours)} (target{" "}
                          {sla.thresholdHours}h) · {c.locationName}
                        </p>
                      </div>
                      <Link
                        to={`/complaints/${c.id}`}
                        className="text-xs font-semibold text-brand-700 hover:underline shrink-0"
                      >
                        Review →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
