import { Sparkles, Cpu, ShieldCheck } from "lucide-react";

const STATUS_STYLES = {
  Pending: "bg-slate-100 text-slate-700 border-slate-300",
  "Under Review": "bg-amber-50 text-amber-800 border-amber-200",
  "In Progress": "bg-blue-50 text-blue-800 border-blue-200",
  Resolved: "bg-emerald-50 text-emerald-800 border-emerald-200"
};

const PRIORITY_STYLES = {
  Critical: "bg-red-50 text-red-800 border-red-200",
  High: "bg-orange-50 text-orange-800 border-orange-200",
  Medium: "bg-amber-50 text-amber-800 border-amber-200",
  Low: "bg-slate-100 text-slate-700 border-slate-200"
};

const PRIORITY_DOTS = {
  Critical: "bg-red-600",
  High: "bg-orange-500",
  Medium: "bg-amber-500",
  Low: "bg-slate-400"
};

export function StatusBadge({ status = "Pending" }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Pending;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style}`}
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority = "Medium" }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium;
  const dot = PRIORITY_DOTS[priority] || PRIORITY_DOTS.Medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {priority}
    </span>
  );
}

export function WingBadge({ wing }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-navy-900/5 text-navy-900 border border-navy-900/15 whitespace-nowrap">
      {wing}
    </span>
  );
}

export function AiSourceBadge({ source, overriddenByAdmin }) {
  if (overriddenByAdmin) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200">
        <ShieldCheck className="w-3.5 h-3.5" />
        Admin Verified
      </span>
    );
  }
  if (source === "gemini") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
        <Sparkles className="w-3.5 h-3.5" />
        Gemini AI Triage
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
      <Cpu className="w-3.5 h-3.5" />
      Rule-Based Fallback
    </span>
  );
}
