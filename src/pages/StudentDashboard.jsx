import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  PlusCircle,
  Wrench
} from "lucide-react";
import { PortalLayout } from "../components/layout/PortalLayout.jsx";
import { KpiCard } from "../components/ui/KpiCard.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { PriorityBadge, StatusBadge, WingBadge } from "../components/ui/Badges.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { subscribeStudentComplaints } from "../services/complaintService.js";
import { formatShortDate, isPendingStatus } from "../utils/formatters.js";

export function StudentDashboard() {
  const { user, profile } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.uid) return () => {};
    setLoading(true);
    const unsub = subscribeStudentComplaints(
      user.uid,
      (rows) => {
        setComplaints(rows);
        setLoading(false);
        setError("");
      },
      (err) => {
        setError(err?.message || "Unable to load your complaints.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user?.uid]);

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) => isPendingStatus(c.status)).length;
    const inProgress = complaints.filter((c) => c.status === "In Progress").length;
    const resolved = complaints.filter((c) => c.status === "Resolved").length;
    return { total, pending, inProgress, resolved };
  }, [complaints]);

  const recentComplaints = complaints.slice(0, 6);

  return (
    <PortalLayout
      title={`Welcome, ${profile?.name || user?.displayName || "Student"}`}
      subtitle="NMIET Student Issue & Maintenance Tracking Workspace"
      actions={
        <Link to="/student/report" className="cf-btn-primary">
          <PlusCircle className="h-4 w-4" />
          Report Issue
        </Link>
      }
    >
      <div className="space-y-6">
        {error ? (
          <div role="alert" className="rounded-md bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-sm text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Total Complaints"
            value={loading ? "—" : stats.total}
            subtext="Your submitted tickets"
            icon={FileText}
            tone="neutral"
          />
          <KpiCard
            label="Pending"
            value={loading ? "—" : stats.pending}
            subtext="Pending & under review"
            icon={Clock}
            tone="amber"
          />
          <KpiCard
            label="In Progress"
            value={loading ? "—" : stats.inProgress}
            subtext="Active maintenance work"
            icon={Wrench}
            tone="blue"
          />
          <KpiCard
            label="Resolved"
            value={loading ? "—" : stats.resolved}
            subtext="Completed by campus teams"
            icon={CheckCircle2}
            tone="teal"
          />
        </div>

        {/* Quick Wing Report Shortcuts */}
        <div className="cf-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Quick Report by NMIET Facility
              </h2>
              <p className="text-xs text-slate-500">
                Start a pre-selected complaint for a specific campus wing or facility.
              </p>
            </div>
            <Link
              to="/student/tracking"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              View full complaint log
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Link
              to="/student/report?wing=A%20Wing&type=Computer%20Laboratories"
              className="p-3 rounded-md border border-slate-200 hover:border-brand-600 hover:bg-blue-50/40 transition text-left"
            >
              <p className="text-xs font-semibold text-navy-900">
                A Wing · Computer Labs
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Workstations, software & power
              </p>
            </Link>
            <Link
              to="/student/report?wing=B%20Wing&type=Computer%20Laboratories"
              className="p-3 rounded-md border border-slate-200 hover:border-brand-600 hover:bg-blue-50/40 transition text-left"
            >
              <p className="text-xs font-semibold text-navy-900">
                B Wing · Computer Labs
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Hardware, displays & network
              </p>
            </Link>
            <Link
              to="/student/report?wing=C%20Wing&type=Library"
              className="p-3 rounded-md border border-teal-200 bg-teal-50/30 hover:border-teal-600 hover:bg-teal-50/60 transition text-left"
            >
              <p className="text-xs font-semibold text-teal-900">
                C Wing · Campus Library
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Wi-Fi, lighting, AC & desks
              </p>
            </Link>
            <Link
              to="/student/report"
              className="p-3 rounded-md border border-slate-200 hover:border-navy-900 hover:bg-slate-50 transition text-left"
            >
              <p className="text-xs font-semibold text-navy-900">
                Other Wing / Classroom
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Select any verified NMIET zone
              </p>
            </Link>
          </div>
        </div>

        {/* Recent Complaints Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Complaints
            </h2>
            {complaints.length > 6 ? (
              <Link
                to="/student/tracking"
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                See all {complaints.length} complaints
              </Link>
            ) : null}
          </div>

          {loading ? (
            <div role="status" aria-live="polite" className="cf-card p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading your submitted complaints...
            </div>
          ) : recentComplaints.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No complaints submitted yet"
              description="When you report an infrastructure, electrical, IT, laboratory, or library issue at NMIET, it will appear here with live status tracking."
              action={
                <Link to="/student/report" className="cf-btn-primary">
                  <PlusCircle className="h-4 w-4" />
                  Submit Your First Complaint
                </Link>
              }
            />
          ) : (
            <div className="cf-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Ticket</th>
                      <th className="px-4 py-3">Issue</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Category & AI Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Submitted</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {recentComplaints.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition">
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {c.ticketCode || c.id.slice(0, 8)}
                        </td>
                        <td className="px-4 py-3 min-w-[200px]">
                          <p className="font-medium text-slate-900 line-clamp-1">
                            {c.title}
                          </p>
                          <p className="text-xs text-slate-500 line-clamp-1">
                            {c.department}
                          </p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            <WingBadge wing={c.wing} />
                            <span className="text-xs text-slate-500">
                              {c.locationType}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span className="text-xs font-medium text-slate-700">
                              {c.category}
                            </span>
                            <PriorityBadge priority={c.priority} />
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatShortDate(c.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Link
                            to={`/complaints/${c.id}`}
                            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                          >
                            Track Details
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
