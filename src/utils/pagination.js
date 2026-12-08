/**
 * Pure client-side pagination helper to keep complaint queues fast on mobile & desktop.
 */

export function paginateItems(items = [], requestedPage = 1, pageSize = 15) {
  const safeSize = Math.max(1, Math.floor(Number(pageSize) || 15));
  const totalItems = Array.isArray(items) ? items.length : 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const page = Math.min(totalPages, Math.max(1, Math.floor(Number(requestedPage) || 1)));
  const startIdx = (page - 1) * safeSize;
  const endIdx = Math.min(totalItems, startIdx + safeSize);

  return {
    items: Array.isArray(items) ? items.slice(startIdx, endIdx) : [],
    page,
    pageSize: safeSize,
    totalItems,
    totalPages,
    startItem: totalItems === 0 ? 0 : startIdx + 1,
    endItem: endIdx,
    hasPrev: page > 1,
    hasNext: page < totalPages
  };
}
