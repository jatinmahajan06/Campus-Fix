export function EmptyState({
  icon: Icon,
  title,
  description,
  action
}) {
  return (
    <div className="cf-card px-6 py-12 text-center">
      {Icon ? (
        <div className="mx-auto mb-3 h-11 w-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
          <Icon className="h-5 w-5" strokeWidth={1.75} />
        </div>
      ) : null}
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {description ? (
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
