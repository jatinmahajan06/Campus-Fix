import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  GraduationCap,
  Inbox,
  MapPin
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getInitials } from "../../utils/formatters.js";
import { BrandLogo } from "../ui/BrandLogo.jsx";

export function PortalLayout({ title, subtitle, actions, children }) {
  const { profile, user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const studentNav = [
    { to: "/student", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/student/report", label: "Report an Issue", icon: PlusCircle },
    { to: "/student/tracking", label: "Complaint Tracking", icon: ClipboardList },
    { to: "/settings", label: "Profile & Settings", icon: Settings }
  ];

  const adminNav = [
    { to: "/admin", label: "Admin Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/complaints", label: "Complaint Management", icon: Inbox },
    { to: "/admin/analytics", label: "Analytics & Insights", icon: BarChart3 },
    { to: "/admin/locations", label: "Locations & QR Codes", icon: MapPin },
    { to: "/settings", label: "Profile & Settings", icon: Settings }
  ];

  const navItems = isAdmin ? adminNav : studentNav;
  const displayName =
    profile?.name || user?.displayName || user?.email || "NMIET User";

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  useEffect(() => {
    if (!mobileOpen) return () => {};
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-navy-900 text-slate-200">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <BrandLogo dark />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/10"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-2">
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium border ${
            isAdmin
              ? "bg-teal-600/15 border-teal-400/25 text-teal-200"
              : "bg-blue-500/15 border-blue-400/25 text-blue-200"
          }`}
        >
          {isAdmin ? (
            <ShieldCheck className="h-4 w-4 shrink-0" />
          ) : (
            <GraduationCap className="h-4 w-4 shrink-0" />
          )}
          <span className="truncate">
            {isAdmin ? "Administrator Console" : "Student Issue Portal"}
          </span>
        </div>
      </div>

      <nav aria-label="Portal navigation" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-[3px] text-sm font-medium transition border-l-2 ${
                  isActive
                    ? "bg-brand-600/20 border-brand-500 text-white shadow-subtle"
                    : "border-transparent text-slate-300 hover:text-white hover:bg-white/5"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="flex items-center gap-3 px-2">
          <div className="h-8 w-8 rounded-full bg-navy-700 border border-white/15 flex items-center justify-center text-xs font-semibold text-white shrink-0">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {user?.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 border border-white/10 transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f5f5f5]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[3px] focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-elevated"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div
          id="portal-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Portal navigation drawer"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-navy-950/50 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-elevated">
            {sidebarContent}
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                aria-label="Open navigation menu"
                aria-expanded={mobileOpen}
                aria-controls="portal-mobile-drawer"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg font-semibold text-slate-900 truncate">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="text-xs text-slate-500 truncate">{subtitle}</p>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              {actions}
            </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 focus:outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
