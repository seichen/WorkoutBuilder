// The list routes return one page at a time, so no single request reads the whole collection.
export const PAGE_SIZE = 100; // frontend/src/api.js relies on this

// Applies "?page=N" (from 1) to a query. The query needs a sort with no ties.
export function paginate(query, { page }) {
  const number = Math.min(Math.max(Math.trunc(Number(page)) || 1, 1), 100_000);
  return query.skip((number - 1) * PAGE_SIZE).limit(PAGE_SIZE);
}
