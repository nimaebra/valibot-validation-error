import { useMemo, useSyncExternalStore } from 'react';

const RAW_BASE = import.meta.env.BASE_URL || '/';
export const BASE_PATH = RAW_BASE.endsWith('/') ? RAW_BASE.slice(0, -1) : RAW_BASE;

export function withBase(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_PATH}${normalized}`;
}

/** Removes the deploy base and any trailing slash. */
export function stripBase(pathname: string, base = BASE_PATH): string {
  const inBase = base !== '' && (pathname === base || pathname.startsWith(`${base}/`));
  const rest = inBase ? pathname.slice(base.length) : pathname;
  return rest.replace(/\/+$/, '') || '/';
}

let serverPath = '/';
/** Sets the route used while prerendering, where there is no `window`. */
export function setServerPath(path: string): void {
  serverPath = path;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  window.addEventListener('hashchange', onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener('hashchange', onChange);
  };
}

const currentPath = () => stripBase(window.location.pathname);

export function useRoute(): { path: string; hash: string } {
  const path = useSyncExternalStore(subscribe, currentPath, () =>
    typeof window === 'undefined' ? serverPath : currentPath(),
  );
  // Prerendered HTML never sees the hash, so hydration starts without one.
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => '',
  );
  return useMemo(() => ({ path, hash }), [path, hash]);
}

export function navigate(path: string, options?: { replace?: boolean; hash?: string }): void {
  const url = `${withBase(path)}${options?.hash ?? ''}`;
  window.history[options?.replace ? 'replaceState' : 'pushState']({}, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
  if (!options?.hash) {
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.getElementById('main')?.focus({ preventScroll: true });
  }
}
