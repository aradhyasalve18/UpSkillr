import { useCallback, useEffect, useRef, useState } from "react";
import { errMsg } from "../utils/format";

/**
 * Tiny data-fetching hook.
 *   const { data, loading, error, reload, setData } = useFetch(() => fetcher(), [deps]);
 * `fn` should resolve to the final value (not the axios response).
 * `reload()` shows the loading state; `refresh()` re-fetches silently (used to re-sync live data).
 */
export default function useFetch(fn, deps = [], { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");
  const alive = useRef(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const result = await fnRef.current();
      if (alive.current) setData(result);
    } catch (err) {
      if (alive.current) setError(errMsg(err, "Could not load this data."));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    if (enabled) run(false);
    return () => {
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  const reload = useCallback(() => run(false), [run]);
  const refresh = useCallback(() => run(true), [run]);

  return { data, loading, error, reload, refresh, setData };
}
