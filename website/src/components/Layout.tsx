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

function GithubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { path } = useRoute();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchUsed, setSearchUsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const overHero = path === '/' && !scrolled && !menuOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
            'inline-flex min-h-8 items-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-muted max-md:min-h-11 pointer-coarse:min-h-11',
            active && 'bg-secondary hover:bg-secondary',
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

      <header
        className={cn(
          'sticky top-0 z-40 border-b transition-colors duration-200',
          overHero
            ? 'border-transparent bg-transparent'
            : 'border-border bg-background/90 backdrop-blur-md',
        )}
      >
        <div className="wrap flex h-15 items-center gap-6 max-lg:gap-4 max-md:gap-2">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex min-h-11 min-w-0 items-center gap-2.5 text-[0.95rem] font-bold tracking-tight max-md:gap-2 max-md:text-sm"
          >
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary font-mono text-xs font-semibold text-primary-foreground"
            >
              v!
            </span>
            <span className="truncate">valibot-validation-error</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {navLinks('')}
          </nav>

          <div className="ml-auto flex items-center gap-1 max-md:-mr-3 max-md:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openSearch}
              className="font-medium text-muted-foreground max-md:border-transparent max-md:bg-transparent max-md:px-0 max-md:text-foreground dark:max-md:border-transparent dark:max-md:bg-transparent"
            >
              <Search />
              <span className="max-md:sr-only">Search docs</span>
              <kbd className="ml-1.5 rounded border border-border bg-muted px-1.5 font-mono text-xs font-normal max-lg:hidden">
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
              aria-label="GitHub repository"
              className="hidden size-9 items-center justify-center rounded-lg hover:bg-muted md:inline-flex pointer-coarse:size-11 [&_svg]:size-4"
            >
              <GithubIcon />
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
            <a
              href={REPO_URL}
              className="inline-flex min-h-11 items-center px-3 text-sm font-medium"
            >
              GitHub
            </a>
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border">
        <div className="wrap flex flex-wrap items-center gap-x-5 py-6 text-sm text-muted-foreground">
          <p className="mr-auto flex flex-wrap items-center gap-x-5 gap-y-1 py-2">
            <span className="font-mono text-foreground">valibot-validation-error</span>
            <span>Version {VERSION}</span>
            <span>MIT License</span>
            <span>Not affiliated with Valibot</span>
          </p>
          {[
            ['/docs/getting-started', 'Docs'],
            ['/playground', 'Playground'],
            ['/docs/changelog', 'Changelog'],
          ].map(([to = '/', label]) => (
            <Link
              key={to}
              to={to}
              className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
            >
              {label}
            </Link>
          ))}
          {[
            [NPM_URL, 'npm'],
            [REPO_URL, 'GitHub'],
            [`${import.meta.env.BASE_URL}llms.txt`, 'llms.txt'],
          ].map(([href, label]) => (
            <a
              key={label}
              href={href}
              className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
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
