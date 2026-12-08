export function BrandLogo({ dark = false, showInstitution = true }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`h-8 w-8 rounded-md flex items-center justify-center border ${
          dark
            ? "bg-white/10 border-white/15 text-white"
            : "bg-navy-900 border-navy-800 text-white"
        }`}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 20V7L12 3L20 7V20"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9 13.5L11.2 15.7L15.5 11"
            stroke="#2DD4BF"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-sm font-bold tracking-tight ${
              dark ? "text-white" : "text-navy-900"
            }`}
          >
            CampusFix
          </span>
          {showInstitution ? (
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                dark
                  ? "bg-teal-500/15 text-teal-300 border border-teal-400/20"
                  : "bg-slate-100 text-slate-600 border border-slate-200"
              }`}
            >
              NMIET
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
