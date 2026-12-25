import { Github, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { navigate, useRoute } from '../lib/router';
import { SearchModal } from './SearchModal';

interface LayoutProps {
  children: ReactNode;
}

const NAV_LINKS = [
  { label: 'Docs', path: '/docs/getting-started' },
  { label: 'Playground', path: '/playground' },
  { label: 'Examples', path: '/examples' },
];

export function Layout({ children }: LayoutProps) {
  const { path } = useRoute();
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    <div className="flex min-h-screen flex-col bg-[var(--canvas)] text-[var(--ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/');
              }}
              className="flex cursor-pointer items-center gap-2.5 text-left"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-xs font-semibold text-[var(--accent)]">
                v!
              </span>
              <span className="font-semibold tracking-tight text-[14.5px] text-[var(--ink)]">
                valibot-validation-error
              </span>
              <span className="hidden rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted)] sm:inline-block">
                v1.1.0
              </span>
            </button>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
              {NAV_LINKS.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive(item.path)
                      ? 'bg-[var(--surface-subtle)] text-[var(--ink)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden cursor-pointer items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] sm:flex"
              aria-label="Search documentation"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search docs...</span>
              <kbd className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] sm:hidden"
              aria-label="Search documentation"
            >
              <Search className="h-4 w-4" />
            </button>

            <a
              href="https://github.com/nimaebra/valibot-validation-error"
              target="_blank"
              rel="noreferrer"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              aria-label="GitHub repository"
            >
              <Github className="h-4 w-4" />
            </a>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] md:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(item.path);
                  }}
                  className={`cursor-pointer rounded-md px-3 py-2 text-left text-sm font-medium ${
                    isActive(item.path)
                      ? 'bg-[var(--surface-subtle)] text-[var(--ink)]'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-mono text-[var(--ink-secondary)]">valibot-validation-error</span>
            <span>MIT License</span>
            <span>Zero runtime dependencies</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/docs/getting-started')}
              className="cursor-pointer hover:text-[var(--ink)]"
            >
              Documentation
            </button>
            <button
              type="button"
              onClick={() => navigate('/playground')}
              className="cursor-pointer hover:text-[var(--ink)]"
            >
              Playground
            </button>
            <a
              href="https://www.npmjs.com/package/valibot-validation-error"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--ink)]"
            >
              npm
            </a>
            <a
              href="https://github.com/nimaebra/valibot-validation-error"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--ink)]"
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
