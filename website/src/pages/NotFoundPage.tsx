import { Link } from '@/components/Link';

export function NotFoundPage() {
  return (
    <div className="wrap py-24">
      <h1 className="text-3xl font-extrabold sm:text-4xl">This page doesn&apos;t exist</h1>
      <p className="mt-4 max-w-[52ch] text-muted-foreground">
        The address may be mistyped, or the page may have moved. Start from the{' '}
        <Link to="/docs/getting-started" className="text-link">
          docs
        </Link>
        , the{' '}
        <Link to="/playground" className="text-link">
          playground
        </Link>{' '}
        or the{' '}
        <Link to="/" className="text-link">
          home page
        </Link>
        .
      </p>
    </div>
  );
}
