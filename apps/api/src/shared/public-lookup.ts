/** Share concurrent refreshes of a viewer-independent lookup. */
export function publicLookup<T>(load: () => Promise<T>, freshMs = 0) {
  let inFlight: Promise<T> | undefined;
  let cached: { value: T; expiresAt: number } | undefined;

  return {
    read(): Promise<T> {
      if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.value);
      if (inFlight) return inFlight;

      const pending = load().then((value) => {
        if (freshMs > 0 && inFlight === pending) {
          cached = { value, expiresAt: Date.now() + freshMs };
        }
        return value;
      }).finally(() => {
        if (inFlight === pending) inFlight = undefined;
      });
      inFlight = pending;
      return pending;
    },
    invalidate() {
      cached = undefined;
      inFlight = undefined;
    },
  };
}
