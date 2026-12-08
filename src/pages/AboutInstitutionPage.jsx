import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { PublicLayout } from "../components/layout/PublicLayout.jsx";
import { CampusImageFrame } from "../components/ui/CampusImageFrame.jsx";
import { INSTITUTION } from "../constants/campus.js";

export function AboutInstitutionPage() {
  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="cf-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                Institutional Identity
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-navy-900">
                {INSTITUTION.fullName}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
                CampusFix is engineered for {INSTITUTION.shortName} under the
                Campus Environment vertical to streamline campus infrastructure
                reporting, accountability, and maintenance resolution.
              </p>
            </div>
            <Link to="/register" className="cf-btn-primary shrink-0">
              Join Student Portal
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <CampusImageFrame
            src="/images/nmiet-official-banner.webp"
            alt="Nutan Maharashtra Institute of Engineering and Technology Official Institutional Banner"
            aspectClass="aspect-auto"
            objectMode="object-contain bg-white"
            containerClass="border-slate-200"
          />
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 cf-card p-6 space-y-4">
            <h2 className="text-base font-bold text-navy-900">
              Problem & Institutional Solution
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Traditional campus maintenance workflows rely on verbal complaints,
              paper forms, and informal messages—causing delayed turnarounds,
              duplicate requests, and zero visibility into pending repairs.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              CampusFix replaces ad-hoc channels with an auditable portal
              spanning NMIET’s A Wing, B Wing, and C Wing (including the C Wing
              Library and Computer Laboratories across all wings).
            </p>
          </div>

          <div className="lg:col-span-6 cf-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-700" />
              <h2 className="text-base font-bold text-navy-900">
                Security & Data Governance
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
                <span>
                  Students can only read and track complaints filed under their
                  own UID; self-elevation to Administrator is blocked in
                  Firestore Rules.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
                <span>
                  Duplicate complaint detection uses a separate non-PII signal
                  index so private student identities are never exposed.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Lock className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                <span>
                  Google Gemini API keys stay strictly server-side behind
                  authenticated{" "}
                  <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">
                    /api/classify
                  </code>{" "}
                  requests.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
