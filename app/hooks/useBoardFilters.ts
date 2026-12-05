import { useCallback, useMemo, useState } from "react";

/**
 * Filter state for a board. `defaults` must be a module-level constant so its
 * identity stays stable. `initial` overrides some defaults on first render.
 */
export function useBoardFilters<F extends object>(
  defaults: F,
  initial?: Partial<F>,
) {
  const [filters, setFilters] = useState<F>(() => ({
    ...defaults,
    ...initial,
  }));

  const update = useCallback(
    (patch: Partial<F>) => setFilters((prev) => ({ ...prev, ...patch })),
    [],
  );
  const reset = useCallback(() => setFilters(defaults), [defaults]);

  const isFiltered = useMemo(
    () =>
      (Object.keys(defaults) as (keyof F)[]).some(
        (key) => filters[key] !== defaults[key],
      ),
    [defaults, filters],
  );

  return { filters, update, reset, isFiltered } as const;
}

/** The SearchBar hands the boards a URL-encoded string; this never throws. */
export function searchFromLocation(locationSearch?: string): string {
  if (!locationSearch) return "";
  try {
    return decodeURIComponent(locationSearch);
  } catch {
    return locationSearch;
  }
}
