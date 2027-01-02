import { Component, type ReactNode } from 'react';
import Link from './Link';
import { QueryErrorResetBoundary } from '@tanstack/react-query';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { HttpError } from '../Utils/fetchJson';
import { Page, buttonClass } from './ui';

/** A page's code didn't arrive: offline, or replaced by a newer release. */
const isChunkError = (error: Error) =>
  /dynamically imported module|importing a module script|preload css/i.test(
    error.message
  );

function ErrorView({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const notFound = error instanceof HttpError && error.status === 404;
  const title = notFound ? 'Nothing found here' : 'Something went wrong';
  useDocumentTitle(title);

  return (
    <Page>
      <div className="frame px-5 py-14 text-center">
        <h1 className="t-h1 text-ink">{title}</h1>
        <p className="mx-auto mt-2 max-w-md t-body text-muted">
          {notFound
            ? "That page doesn't exist in the Pokédex."
            : isChunkError(error)
              ? "This page couldn't be loaded. Check your connection and try again."
              : "We couldn't reach PokeAPI. Check your connection and try again."}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {!notFound && (
            <button
              type="button"
              // React remembers a failed page, so only a reload gets it again
              onClick={
                isChunkError(error) ? () => window.location.reload() : onRetry
              }
              className={buttonClass('primary', 'lg')}
            >
              Try again
            </button>
          )}
          <Link to="/dex" className={buttonClass('accent', 'lg')}>
            Back to the Pokédex
          </Link>
        </div>
      </div>
    </Page>
  );
}

type Fallback = (error: Error, retry: () => void) => ReactNode;

interface BoundaryProps {
  children: ReactNode;
  resetKey: string;
  onReset: () => void;
  fallback: Fallback;
}

class Boundary extends Component<BoundaryProps, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(previous: BoundaryProps) {
    // leaving what failed clears the error
    if (this.state.error && previous.resetKey !== this.props.resetKey) {
      this.reset();
    }
  }

  reset = () => {
    this.props.onReset();
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    return error ? this.props.fallback(error, this.reset) : this.props.children;
  }
}

const pageFallback: Fallback = (error, retry) => (
  <ErrorView error={error} onRetry={retry} />
);

/** Shows the whole-page error, or `fallback` for just one part of a page. */
export default function ErrorBoundary({
  children,
  resetKey,
  onReset,
  fallback = pageFallback,
}: {
  children: ReactNode;
  resetKey: string;
  /** Before trying again */
  onReset?: () => void;
  fallback?: Fallback;
}) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <Boundary
          resetKey={resetKey}
          onReset={() => {
            reset();
            onReset?.();
          }}
          fallback={fallback}
        >
          {children}
        </Boundary>
      )}
    </QueryErrorResetBoundary>
  );
}

/** Keeps a failed request to the part of the page that needed it. */
export function PartBoundary({
  children,
  resetKey = '',
  onReset,
  className = '',
}: {
  children: ReactNode;
  resetKey?: string;
  onReset?: () => void;
  className?: string;
}) {
  return (
    <ErrorBoundary
      resetKey={resetKey}
      onReset={onReset}
      fallback={(_, retry) => (
        <div
          role="alert"
          className={`flex flex-wrap items-center justify-center gap-3 rounded-row border-2 border-dashed border-line px-4 py-5 text-center ${className}`}
        >
          <p className="t-body text-muted">This part didn’t load.</p>
          <button
            type="button"
            onClick={retry}
            className={buttonClass('secondary', 'sm')}
          >
            Try again
          </button>
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  );
}
