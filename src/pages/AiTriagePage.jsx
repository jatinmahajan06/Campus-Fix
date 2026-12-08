import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  QrCode,
  Wrench
} from "lucide-react";
import { PublicLayout } from "../components/layout/PublicLayout.jsx";
import { CATEGORIES, PRIORITIES } from "../constants/campus.js";

export function AiTriagePage() {
  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="cf-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              AI Complaint Intelligence Engine
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-navy-900">
              Automated Classification, Prioritisation & Routing
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Every submitted ticket passes through a server-side Gemini AI
              triage endpoint with JSON Schema validation and an automatic
              deterministic fallback engine.
            </p>
          </div>
          <Link to="/student/report" className="cf-btn-primary shrink-0">
            Try Issue Reporting
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* 3-Step Workflow */}
        <div className="grid md:grid-cols-3 gap-5">
          <div className="cf-card p-6 space-y-3">
            <div className="h-9 w-9 rounded-[3px] bg-navy-900 text-white flex items-center justify-center">
              <QrCode className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">
              1. Authoritative Location & Duplicate Check
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Students pick a verified Wing, Facility Type, and Location (or scan
              a campus QR code). Non-PII duplicate signals warn about open
              issues without blocking submission.
            </p>
          </div>

          <div className="cf-card p-6 space-y-3">
            <div className="h-9 w-9 rounded-[3px] bg-brand-600 text-white flex items-center justify-center">
              <Cpu className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">
              2. Gemini JSON Schema & Rule Fallback
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Server-side{" "}
              <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">
                /api/classify
              </code>{" "}
              evaluates the description alongside wing, facility equipment context,
              and non-PII open history to output category, priority, department,
              and reason—falling back cleanly on rule-based analysis when needed.
            </p>
          </div>

          <div className="cf-card p-6 space-y-3">
            <div className="h-9 w-9 rounded-[3px] bg-teal-700 text-white flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">
              3. Human-in-the-Loop Admin Control
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              AI never automatically closes tickets. Campus administrators review
              triage assessments, override values when necessary, assign staff,
              and log resolution updates.
            </p>
          </div>
        </div>

        {/* Categories, Priority Levels & Structured Output */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 cf-card p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Supported Classification Taxonomy
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Strict schema enums enforced before saving to Cloud Firestore
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                9 Maintenance Categories
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CATEGORIES.map((cat) => (
                  <div
                    key={cat}
                    className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-[3px] px-2.5 py-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                    <span className="truncate">{cat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                4 Priority & Severity Levels
              </p>
              <div className="flex flex-wrap gap-2">
                {PRIORITIES.map((p) => (
                  <span
                    key={p}
                    className="px-2.5 py-1 rounded-[3px] text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 cf-card p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-navy-900" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Illustrative Structured Output Schema
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-500">
                POST /api/classify
              </span>
            </div>

            <pre className="text-xs font-mono bg-navy-900 text-slate-100 p-4 rounded-[4px] overflow-x-auto leading-relaxed">
{`{
  "category": "Computer Laboratory Equipment",
  "priority": "High",
  "severity": "High",
  "department": "Computer Laboratory Support",
  "summary": "Workstation power failure reported in A Wing Computer Laboratory.",
  "recommended_action": "Inspect power supply unit and UPS circuit at workstation.",
  "reason": "Category matched workstation/power failure terms within Computer Laboratories; High priority reflects lab outage impact.",
  "confidence": 0.91
}`}
            </pre>

            <div className="rounded-[4px] bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
              <p className="font-semibold text-navy-900">
                Priority Rubric (Suggested Triage Guidelines — Admin Retains Control)
              </p>
              <div className="grid sm:grid-cols-2 gap-2 text-slate-600">
                <p>
                  <strong className="text-red-700">Critical:</strong> Immediate
                  safety hazards, sparks, exposed wiring, smoke, or flooding.
                </p>
                <p>
                  <strong className="text-orange-700">High:</strong> Major equipment
                  or network outage blocking academic/laboratory activities.
                </p>
                <p>
                  <strong className="text-amber-700">Medium:</strong> Operational
                  disruption affecting normal classroom or facility usage.
                </p>
                <p>
                  <strong className="text-slate-700">Low:</strong> Minor wear or
                  limited-impact inconvenience.
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              The student’s chosen wing and location always remain authoritative:
              AI never invents room numbers, laboratory names, or floor counts.
            </p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
