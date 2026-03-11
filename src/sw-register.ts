export function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });

      // Wait for SW to be active and controlling this page
      await navigator.serviceWorker.ready;

      // Small delay to let the page fully initialize and collect resource timings
      await new Promise(resolve => setTimeout(resolve, 500));

      // Collect all resources loaded by this page via Performance API
      const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      const origin = window.location.origin;

      const urlsToWarm = new Set<string>([
        origin + '/',
        window.location.href,
      ]);

      for (const entry of entries) {
        if (entry.name.startsWith(origin)) {
          urlsToWarm.add(entry.name);
        }
      }

      // Re-fetch each URL so the SW can cache them (bypass browser cache to force SW handler)
      await Promise.allSettled(
        Array.from(urlsToWarm).map(url =>
          fetch(url, { cache: 'reload' }).catch(() => {/* ignore errors */})
        )
      );
    } catch (err) {
      console.warn('SW registration/caching failed:', err);
    }
  });
}
