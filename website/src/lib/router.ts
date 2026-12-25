import { useEffect, useState } from 'react';

const RAW_BASE = import.meta.env.BASE_URL || '/';
export const BASE_PATH = RAW_BASE.endsWith('/') ? RAW_BASE.slice(0, -1) : RAW_BASE;

export function withBase(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_PATH}${normalized}` || '/';
}

export function stripBase(pathname: string): string {
  if (BASE_PATH && pathname.startsWith(BASE_PATH)) {
    const rest = pathname.slice(BASE_PATH.length);
    return rest.startsWith('/') ? rest : `/${rest}`;
  }
  return pathname || '/';
}

export function navigate(path: string, options?: { replace?: boolean; hash?: string }): void {
  const url = `${withBase(path)}${options?.hash ?? ''}`;
  if (options?.replace) {
    window.history.replaceState({}, '', url);
  } else {
    window.history.pushState({}, '', url);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
  if (!options?.hash) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

export function useRoute(): { path: string; hash: string } {
  const [route, setRoute] = useState(() => ({
    path: stripBase(window.location.pathname),
    hash: window.location.hash,
  }));

  useEffect(() => {
    const handle = () => {
      setRoute({
        path: stripBase(window.location.pathname),
        hash: window.location.hash,
      });
    };
    window.addEventListener('popstate', handle);
    window.addEventListener('hashchange', handle);
    return () => {
      window.removeEventListener('popstate', handle);
      window.removeEventListener('hashchange', handle);
    };
  }, []);

  return route;
}
