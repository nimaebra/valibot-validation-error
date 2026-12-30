import { useEffect } from 'react';
import { useRoute } from './router';

/** Scrolls to the element named by the URL hash after client-side navigation. */
export function useHashScroll(): void {
  const { path, hash } = useRoute();
  // `path` is listed so that the same hash on another page scrolls again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [path, hash]);
}
