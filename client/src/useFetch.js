import { useEffect, useState } from 'react';

export function useFetch(fn, deps = []) {
  const [state, set] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    let live = true;
    set((s) => ({ ...s, loading: true }));
    fn().then((data) => live && set({ data, error: null, loading: false }))
        .catch((error) => live && set({ data: null, error, loading: false }));
    return () => { live = false; };
  }, deps); // eslint-disable-line
  return state;
}
