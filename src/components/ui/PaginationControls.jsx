import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Accessible pagination bar reused across ticket tables and tracking feeds.
 */
export function PaginationControls({
  pagination,
  onPageChange,
  itemLabel = "records"
}) {
  if (!pagination || pagination.totalItems === 0 || pagination.totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label={`Pagination for ${itemLabel}`}
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-white rounded-b-[4px] text-xs text-slate-600"
    >
      <p>
        Showing{" "}
        <strong className="text-slate-900 tabular-nums">
          {pagination.startItem}–{pagination.endItem}
        </strong>{" "}
        of{" "}
        <strong className="text-slate-900 tabular-nums">
          {pagination.totalItems}
        </strong>{" "}
        {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!pagination.hasPrev}
          onClick={() => onPageChange(pagination.page - 1)}
          aria-label="Previous page"
          className="cf-btn-secondary py-1.5 px-2.5 text-xs"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </button>
        <span className="font-mono text-xs text-slate-700 px-1.5 tabular-nums">
          Page {pagination.page} / {pagination.totalPages}
        </span>
        <button
          type="button"
          disabled={!pagination.hasNext}
          onClick={() => onPageChange(pagination.page + 1)}
          aria-label="Next page"
          className="cf-btn-secondary py-1.5 px-2.5 text-xs"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
