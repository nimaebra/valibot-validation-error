import { Menu, Moon, Search, Sun, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link } from '@/components/Link';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useRoute } from '@/lib/router';
import { cn } from '@/lib/utils';
import { SearchModal } from './SearchModal';

interface LayoutProps {
  children: ReactNode;
}

const NAV_LINKS = [
  { label: 'Docs', path: '/docs/getting-started' },
  { label: 'Playground', path: '/playground' },
  { label: 'Examples', path: '/examples' },
];

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-4', className)}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export function Layout({ children }: LayoutProps) {
  const { path } = useRoute();
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
  );
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHome = path === '/' || path === '';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('vve-theme', next ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  };

  const isActive = (target: string) => {
    if (target.startsWith('/docs')) return path.startsWith('/docs');
    return path === target;
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header
        className={cn(
          'sticky top-0 z-40 transition-colors duration-200',
          isHome && !scrolled
            ? 'border-b border-transparent bg-transparent'
            : 'border-b border-border bg-background/90 backdrop-blur-md',
        )}
      >
        <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-7 items-center justify-center rounded-md bg-primary font-mono text-xs font-semibold text-primary-foreground">
                v!
              </span>
              <span className="shrink-0 whitespace-nowrap text-sm font-bold tracking-tight text-foreground sm:text-[15.5px]">
                valibot-validation-error
              </span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
              {NAV_LINKS.map((item) => (
                <Button
                  key={item.path}
                  variant={isActive(item.path) ? 'secondary' : 'ghost'}
                  size="sm"
                  nativeButton={false}
                  render={<Link to={item.path}>{item.label}</Link>}
                />
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              className="hidden text-muted-foreground sm:inline-flex"
              aria-label="Search documentation"
            >
              <Search data-icon="inline-start" />
              <span>Search docs</span>
              <kbd className="ml-2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                ⌘K
              </kbd>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => setSearchOpen(true)}
              className="sm:hidden"
              aria-label="Search documentation"
            >
              <Search />
            </Button>

            <Button
              variant="ghost"
              size="icon-sm"
              nativeButton={false}
              render={
                <a
                  href="https://github.com/nimaebra/valibot-validation-error"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub repository"
                >
                  <GithubIcon />
                </a>
              }
            />

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="border-t border-border bg-background px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <Button
                  key={item.path}
                  variant={isActive(item.path) ? 'secondary' : 'ghost'}
                  className="justify-start"
                  nativeButton={false}
                  render={
                    <Link to={item.path} onClick={() => setMobileMenuOpen(false)}>
                      {item.label}
                    </Link>
                  }
                />
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-background">
        <Separator />
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="font-mono font-medium text-foreground">valibot-validation-error</span>
            <span>MIT License</span>
            <span>Zero runtime dependencies</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/docs/getting-started" className="transition-colors hover:text-foreground">
              Docs
            </Link>
            <Link to="/playground" className="transition-colors hover:text-foreground">
              Playground
            </Link>
            <Link to="/docs/changelog" className="transition-colors hover:text-foreground">
              Changelog
            </Link>
            <a
              href={`${import.meta.env.BASE_URL}llms.txt`}
              className="transition-colors hover:text-foreground"
            >
              llms.txt
            </a>
            <a
              href="https://www.npmjs.com/package/valibot-validation-error"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-foreground"
            >
              npm
            </a>
            <a
              href="https://github.com/nimaebra/valibot-validation-error"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-foreground"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
