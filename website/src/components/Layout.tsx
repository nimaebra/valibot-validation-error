import { VERSION } from 'virtual:site';
import { Menu, Moon, Search, Sun, X } from 'lucide-react';
import { lazy, type ReactNode, Suspense, useEffect, useState } from 'react';
import { Link } from '@/components/Link';
import { Button } from '@/components/ui/button';
import { NPM_URL, REPO_URL } from '@/lib/meta';
import { useRoute } from '@/lib/router';
import { cn } from '@/lib/utils';

const SearchModal = lazy(() =>
  import('./SearchModal').then((module) => ({ default: module.SearchModal })),
);

const NAV_LINKS = [
  { label: 'Docs', path: '/docs/getting-started', section: '/docs' },
  { label: 'Playground', path: '/playground', section: '/playground' },
  { label: 'Examples', path: '/examples', section: '/examples' },
];

function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem('vve-theme', dark ? 'dark' : 'light');
  } catch {
    // The choice still applies to this visit.
  }
}

/** The brand mark: a field with an error under it. */
function Mark() {
  return (
    <svg viewBox="0 0 28 24" className="h-5 w-6 shrink-0" aria-hidden="true">
      <rect
        x="1.25"
        y="1.25"
        width="25.5"
        height="13"
        rx="3.5"
        strokeWidth="2.5"
        className="fill-error-surface stroke-destructive"
      />
      <rect x="6" y="5.25" width="2.5" height="5" rx="1" className="fill-foreground" />
      <rect x="1" y="19" width="16" height="3" rx="1.5" className="fill-destructive" />
    </svg>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { path } = useRoute();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchUsed, setSearchUsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const openSearch = () => {
    setSearchUsed(true);
    setSearchOpen(true);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchUsed(true);
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navLinks = (className: string) =>
    NAV_LINKS.map((item) => {
      const active = path.startsWith(item.section);
      return (
        <Link
          key={item.path}
          to={item.path}
          aria-current={active ? 'page' : undefined}
          onClick={() => setMenuOpen(false)}
          className={cn(
            'inline-flex min-h-11 items-center underline-offset-[6px] hover:underline',
            active && 'font-semibold underline decoration-2',
            className,
          )}
        >
          {item.label}
        </Link>
      );
    });

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <div className="wrap flex h-16 items-center gap-7 max-lg:gap-5 max-md:gap-2">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex min-h-11 min-w-0 items-center gap-2.5 font-bold tracking-tight max-md:gap-2 max-md:text-[0.95rem]"
          >
            <Mark />
            <span className="truncate">valibot-validation-error</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
            {navLinks('')}
          </nav>

          <div className="ml-auto flex items-center gap-1 max-md:-mr-3 max-md:gap-0">
            <Button type="button" variant="ghost" onClick={openSearch} className="max-md:px-0">
              <Search />
              <span className="max-md:sr-only">Search</span>
              <kbd className="font-sans text-xs font-normal text-muted-foreground max-lg:hidden">
                ⌘K
              </kbd>
            </Button>
            <Link
              to="/docs/changelog"
              className="hidden min-h-11 items-center px-3 text-sm text-muted-foreground hover:text-foreground lg:inline-flex"
            >
              v{VERSION}
            </Link>
            <a
              href={REPO_URL}
              className="hidden min-h-11 items-center px-3 text-sm font-semibold hover:underline lg:inline-flex"
            >
              GitHub
            </a>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Switch between light and dark"
            >
              <Moon className="dark:hidden" />
              <Sun className="hidden dark:block" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMenuOpen((open) => !open)}
              className="md:hidden"
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              {menuOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Main"
            className="wrap flex flex-col border-t border-border py-2 md:hidden"
          >
            {navLinks('')}
            <a href={REPO_URL} className="inline-flex min-h-11 items-center">
              GitHub
            </a>
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border bg-card">
        <div className="wrap flex flex-wrap items-center gap-x-6 py-6 text-sm text-muted-foreground">
          <p className="mr-auto py-2">
            Version {VERSION}, MIT licensed. Not affiliated with the Valibot project.
          </p>
          {[
            [NPM_URL, 'npm'],
            [REPO_URL, 'GitHub'],
            [`${import.meta.env.BASE_URL}llms.txt`, 'llms.txt'],
          ].map(([href, label]) => (
            <a
              key={label}
              href={href}
              className="inline-flex min-h-11 min-w-11 items-center hover:text-foreground hover:underline"
            >
              {label}
            </a>
          ))}
        </div>
      </footer>

      {searchUsed && (
        <Suspense fallback={null}>
          <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
