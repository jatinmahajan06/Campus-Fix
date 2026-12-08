import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench
} from "lucide-react";
import { PublicLayout } from "../components/layout/PublicLayout.jsx";
import { CampusImageFrame } from "../components/ui/CampusImageFrame.jsx";
import { INSTITUTION } from "../constants/campus.js";
import { useAuth } from "../context/AuthContext.jsx";

export function LandingPage() {
  const { user, isAdmin } = useAuth();

  return (
    <PublicLayout>
      {/* Hero Section (Image 1: Main NMIET College Building) */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[3px] bg-brand-50 border border-brand-100 text-xs font-semibold text-brand-700">
              <span className="h-2 w-2 rounded-full bg-brand-600" />
              {INSTITUTION.shortName} Institutional Infrastructure Desk
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-bold tracking-tight text-navy-900 leading-[1.15]">
                {INSTITUTION.tagline}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Centralised campus issue reporting, AI-assisted classification,
                and transparent resolution tracking engineered specifically for{" "}
                <span className="font-semibold text-slate-800">
                  {INSTITUTION.fullName}
                </span>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={user ? (isAdmin ? "/admin" : "/student/report") : "/login"}
                className="cf-btn-primary px-5 py-2.5"
              >
                {user
                  ? isAdmin
                    ? "Open Admin Console"
                    : "Report Campus Issue"
                  : "Login"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user ? (
                <Link to="/register" className="cf-btn-secondary px-5 py-2.5">
                  Register Account
                </Link>
              ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
              <div className="flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Structured AI Triage
                  </p>
                  <p className="text-xs text-slate-500">
                    Gemini classification + rule fallback
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Building2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    3-Wing Hierarchy
                  </p>
                  <p className="text-xs text-slate-500">
                    A, B, C Wings & C Wing Library
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-navy-800 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Role-Scoped Security
                  </p>
                  <p className="text-xs text-slate-500">
                    Firestore RBAC & private student logs
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <CampusImageFrame
              src="/images/nmiet-main-building.webp"
              alt="Nutan Maharashtra Institute of Engineering and Technology (NMIET) Main Building"
              caption="Nutan Maharashtra Institute of Engineering and Technology (NMIET) — Main Campus Building"
              aspectClass="aspect-[4/3]"
              objectMode="object-cover object-top"
              containerClass="shadow-elevated"
            />
          </div>
        </div>
      </section>

      {/* Real Problem, Affected Users & CampusFix Solution */}
      <section className="py-12 border-b border-slate-200 bg-[#f5f5f5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Why NMIET Needs CampusFix
            </p>
            <h2 className="mt-1 text-2xl font-bold text-navy-900">
              Replacing Informal Maintenance Channels with Accountable Resolution
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Informal verbal complaints, paper registers, and scattered chat
              messages leave maintenance teams without urgency context and leave
              students unable to check whether an issue is already being
              addressed.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            <div className="cf-card p-6 space-y-3 border-t-4 border-t-red-600">
              <div className="flex items-center gap-2 text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <h3 className="text-sm font-bold text-navy-900">
                  The Informal Reporting Gap
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                <li>
                  • <strong className="text-slate-800">Poor visibility:</strong>{" "}
                  Reporters receive no ticket reference or repair timeline after
                  flagging an outage.
                </li>
                <li>
                  • <strong className="text-slate-800">Duplicate overload:</strong>{" "}
                  Multiple students report the same lab PC, Wi-Fi, or water
                  fault separately.
                </li>
                <li>
                  • <strong className="text-slate-800">Weak prioritisation:</strong>{" "}
                  Urgent electrical hazards sit alongside minor repairs without
                  triage rules.
                </li>
                <li>
                  • <strong className="text-slate-800">Zero accountability:</strong>{" "}
                  No auditable record of department assignment or resolution time.
                </li>
              </ul>
            </div>

            <div className="cf-card p-6 space-y-3 border-t-4 border-t-brand-600">
              <div className="flex items-center gap-2 text-brand-700">
                <Users className="h-4 w-4 shrink-0" />
                <h3 className="text-sm font-bold text-navy-900">
                  Who CampusFix Serves at NMIET
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                <li>
                  • <strong className="text-slate-800">Students:</strong>{" "}
                  Simple 3-step location selection across A Wing, B Wing, C Wing,
                  Computer Laboratories, Classrooms, and the C Wing Library.
                </li>
                <li>
                  • <strong className="text-slate-800">Lab &amp; Library Staff:</strong>{" "}
                  Location QR codes and duplicate warnings prevent repeated
                  untracked requests.
                </li>
                <li>
                  • <strong className="text-slate-800">Campus Administrators:</strong>{" "}
                  Unified triage queue, department routing, SLA overdue alerts,
                  and recurring hotspot analytics.
                </li>
              </ul>
            </div>

            <div className="cf-card p-6 space-y-3 border-t-4 border-t-teal-700">
              <div className="flex items-center gap-2 text-teal-700">
                <ClipboardCheck className="h-4 w-4 shrink-0" />
                <h3 className="text-sm font-bold text-navy-900">
                  Why Context-Aware AI Helps
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                <li>
                  • <strong className="text-slate-800">Explainable routing:</strong>{" "}
                  Suggests category, priority, department, and why the decision
                  was reached.
                </li>
                <li>
                  • <strong className="text-slate-800">Context-grounded:</strong>{" "}
                  Evaluates the student&apos;s description alongside NMIET
                  facility equipment and open history—without inventing room
                  numbers.
                </li>
                <li>
                  • <strong className="text-slate-800">Human control:</strong>{" "}
                  Administrators retain full authority to override AI triage and
                  never have tickets closed automatically.
                </li>
              </ul>
            </div>
          </div>

          {/* Clear 4-Step End-to-End Platform Workflow */}
          <div className="cf-card p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-3">
              End-to-End Operational Workflow
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="rounded-[4px] bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <span className="font-mono font-bold text-brand-700">01 · REPORT</span>
                <p className="font-semibold text-navy-900">
                  Select NMIET Wing &amp; Facility
                </p>
                <p className="text-slate-600">
                  Pick A, B, or C Wing (or scan a QR code) and warn if similar
                  open tickets already exist.
                </p>
              </div>
              <div className="rounded-[4px] bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <span className="font-mono font-bold text-brand-700">02 · TRIAGE</span>
                <p className="font-semibold text-navy-900">
                  Explainable AI Classification
                </p>
                <p className="text-slate-600">
                  Gemini JSON schema (plus deterministic fallback) assigns
                  category, priority, reason, and department.
                </p>
              </div>
              <div className="rounded-[4px] bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <span className="font-mono font-bold text-brand-700">03 · RESOLVE</span>
                <p className="font-semibold text-navy-900">
                  Admin Review &amp; Status Audit
                </p>
                <p className="text-slate-600">
                  NMIET administrators review/override AI suggestions, assign
                  teams, and log status updates.
                </p>
              </div>
              <div className="rounded-[4px] bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <span className="font-mono font-bold text-brand-700">04 · LEARN</span>
                <p className="font-semibold text-navy-900">
                  Tracking, SLAs &amp; Hotspots
                </p>
                <p className="text-slate-600">
                  Students track live repair progress while analytics flag
                  overdue tickets and recurring hotspots.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Functional Module Directory — Each Module Opens Its Own Dedicated Page */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Platform Modules
            </p>
            <h2 className="mt-1 text-2xl font-bold text-navy-900">
              Explore CampusFix by Function
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Navigate directly to each dedicated operational module or sign in
              to open your role-specific workspace.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            <Link
              to="/campus-wings"
              className="cf-card p-6 hover:border-brand-600 transition flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-3">
                <div className="h-9 w-9 rounded-[3px] bg-brand-50 text-brand-600 flex items-center justify-center border border-brand-100">
                  <Building2 className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-navy-900 group-hover:text-brand-600 transition">
                  NMIET Wings & Facilities
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Inspect A Wing, B Wing, C Wing, Computer Laboratories across
                  all wings, and the C Wing Library.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                Open Campus Wings
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/ai-triage"
              className="cf-card p-6 hover:border-brand-600 transition flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-3">
                <div className="h-9 w-9 rounded-[3px] bg-navy-900 text-white flex items-center justify-center">
                  <Cpu className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-navy-900 group-hover:text-brand-600 transition">
                  AI Triage & Routing
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  See how Gemini structured JSON classification, duplicate
                  detection, QR reporting, and rule fallback work.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                Explore AI Triage
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to={user ? "/student" : "/login"}
              className="cf-card p-6 hover:border-brand-600 transition flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-3">
                <div className="h-9 w-9 rounded-[3px] bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-navy-900 group-hover:text-brand-600 transition">
                  Student Issue Portal
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Submit maintenance complaints with authoritative location
                  selection, optional photos, and live status tracking.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                {user ? "Go to Student Portal" : "Open Login Options"}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/about"
              className="cf-card p-6 hover:border-brand-600 transition flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-3">
                <div className="h-9 w-9 rounded-[3px] bg-slate-100 text-navy-800 flex items-center justify-center border border-slate-200">
                  <Wrench className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-navy-900 group-hover:text-brand-600 transition">
                  About NMIET & Governance
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Review institutional identity, operational problem statement,
                  and role-based security architecture.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                Read About NMIET
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
