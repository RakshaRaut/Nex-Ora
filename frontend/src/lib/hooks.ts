import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Reads and writes one query-string value (for example `?view=`). */
export function useQueryParam(key: string, fallback: string) {
  const [params, setParams] = useSearchParams();
  const value = params.get(key) ?? fallback;
  const setValue = useCallback(
    (next: string) => {
      setParams(
        (prev) => {
          const copy = new URLSearchParams(prev);
          if (next === fallback) copy.delete(key);
          else copy.set(key, next);
          return copy;
        },
        { replace: true },
      );
    },
    [key, fallback, setParams],
  );
  return [value, setValue] as const;
}
