import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { INSTITUTION } from "../../constants/campus.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { BrandLogo } from "../ui/BrandLogo.jsx";
import { CampusImageFrame } from "../ui/CampusImageFrame.jsx";

const PUBLIC_NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/campus-wings", label: "NMIET Wings" },
  { to: "/ai-triage", label: "AI Triage" },
  { to: "/about", label: "About NMIET" }
];

export function PublicLayout({ children }) {
  const { user, isAdmin } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dashboardRoute = isAdmin ? "/admin" : "/student";

  useEffect(() => {
    if (!mobileMenuOpen) return () => {};
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-slate-800 flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[3px] focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-elevated"
      >
        Skip to main content
      </a>
      {/* Institutional Top Utility Strip */}
      <div className="bg-navy-900 text-slate-200 text-xs border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium tracking-wide">
            {INSTITUTION.fullName} ({INSTITUTION.shortName}) · Smart Campus
            Maintenance Portal
          </span>
          <span className="text-slate-300">
            Campus Environment · A Wing, B Wing & C Wing Library
          </span>
        </div>
      </div>

      {/* Upper Institutional Masthead Banner (Official NMIET Banner) */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <CampusImageFrame
            src="/images/nmiet-official-banner.webp"
            alt="Nutan Maharashtra Institute of Engineering and Technology Official Institutional Banner"
            aspectClass="aspect-auto"
            objectMode="object-contain bg-white"
            framed={false}
          />
        </div>
      </div>

      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="focus:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold">
            {PUBLIC_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `py-5 border-b-2 transition ${
                    isActive
                      ? "text-brand-600 border-brand-600"
                      : "text-slate-700 border-transparent hover:text-brand-600"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <Link to={dashboardRoute} className="cf-btn-primary">
                Open {isAdmin ? "Admin Console" : "Student Portal"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="cf-btn-secondary">
                  Login
                </Link>
                <Link to="/register" className="cf-btn-primary">
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-[3px] border border-slate-200 text-slate-700 hover:bg-slate-50"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-nav"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen ? (
          <nav
            id="public-mobile-nav"
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2"
          >
            {PUBLIC_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-[3px] text-sm font-semibold ${
                    isActive
                      ? "bg-brand-50 text-brand-600"
                      : "text-slate-700 hover:bg-slate-50"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
              {user ? (
                <Link
                  to={dashboardRoute}
                  onClick={() => setMobileMenuOpen(false)}
                  className="cf-btn-primary w-full"
                >
                  Open {isAdmin ? "Admin Console" : "Student Portal"}
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="cf-btn-secondary w-full"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="cf-btn-primary w-full"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </nav>
        ) : null}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>

      {/* Institutional Footer */}
      <footer className="bg-navy-900 text-slate-300 border-t border-navy-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <BrandLogo dark />
            <p className="text-xs text-slate-400">
              {INSTITUTION.fullName} · Campus Environment Maintenance Platform
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-300">
            <Link to="/" className="hover:text-white transition">
              Home
            </Link>
            <Link to="/campus-wings" className="hover:text-white transition">
              NMIET Wings
            </Link>
            <Link to="/ai-triage" className="hover:text-white transition">
              AI Triage
            </Link>
            <Link to="/about" className="hover:text-white transition">
              About NMIET
            </Link>
            <Link to="/login" className="hover:text-white transition">
              Login
            </Link>
            <Link to="/register" className="hover:text-white transition">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
