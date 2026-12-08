import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Monitor
} from "lucide-react";
import { PublicLayout } from "../components/layout/PublicLayout.jsx";
import { CampusImageFrame } from "../components/ui/CampusImageFrame.jsx";
import { WING_METADATA, WINGS } from "../constants/campus.js";

export function CampusWingsPage() {
  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="cf-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Verified Campus Structure
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-navy-900">
              NMIET Wings & Configured Facility Hierarchy
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              CampusFix organises maintenance requests around NMIET’s verified
              three-wing layout. Computer Laboratories are available across all
              three wings, and the Campus Library is located strictly in C Wing.
            </p>
          </div>
          <Link to="/student/report" className="cf-btn-primary shrink-0">
            Report Issue by Wing
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {WINGS.map((wingKey) => {
            const wing = WING_METADATA[wingKey];
            return (
              <div
                key={wing.id}
                className="cf-card overflow-hidden flex flex-col"
              >
                {wing.hasVerifiedPhoto ? (
                  <div className="p-3 bg-slate-50 border-b border-slate-200">
                    <CampusImageFrame
                      src={wing.imagePath}
                      alt={wing.imageAlt}
                      aspectClass="aspect-[16/9]"
                    />
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 border-b border-slate-200">
                    <div className="aspect-[16/9] rounded-[4px] border border-slate-200 bg-white flex flex-col items-center justify-center p-5 text-center">
                      <div className="h-10 w-10 rounded-[4px] bg-navy-900/5 border border-navy-900/10 flex items-center justify-center text-navy-800 mb-2.5">
                        {wing.id === "C Wing" ? (
                          <BookOpen className="h-5 w-5" />
                        ) : (
                          <Building2 className="h-5 w-5" />
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-800">
                        {wing.title} — Institutional Zone
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Neutral architectural placeholder
                      </p>
                    </div>
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-navy-900">
                        {wing.title}
                      </h2>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-[3px] bg-slate-100 text-slate-600 border border-slate-200">
                        {wing.subtitle}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {wing.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Verified Facility Types
                    </p>
                    <ul className="space-y-2">
                      {wing.locationTypes.map((lt) => (
                        <li
                          key={lt}
                          className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700"
                        >
                          <span className="inline-flex items-center gap-2">
                            {lt === "Computer Laboratories" ? (
                              <Monitor className="h-3.5 w-3.5 text-brand-600" />
                            ) : lt === "Library" ? (
                              <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            {lt}
                          </span>
                          <Link
                            to={`/student/report?wing=${encodeURIComponent(
                              wing.title
                            )}&type=${encodeURIComponent(lt)}`}
                            className="text-[11px] font-semibold text-brand-600 hover:underline"
                          >
                            Report →
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
}
