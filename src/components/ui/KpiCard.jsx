export function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = "neutral"
}) {
  const toneClasses = {
    neutral: "text-navy-800 bg-slate-100",
    blue: "text-brand-700 bg-blue-50",
    amber: "text-amber-700 bg-amber-50",
    teal: "text-teal-700 bg-teal-50",
    red: "text-red-700 bg-red-50"
  };

  return (
    <div className="cf-card p-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
          {label}
        </p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {value}
        </p>
        {subtext ? (
          <p className="mt-1 text-xs text-slate-500 truncate">{subtext}</p>
        ) : null}
      </div>
      {Icon ? (
        <div
          className={`shrink-0 h-10 w-10 rounded-lg flex items-center justify-center ${toneClasses[tone] || toneClasses.neutral}`}
        >
          <Icon className="h-5 w-5" strokeWidth={1.75} />
        </div>
      ) : null}
    </div>
  );
}
