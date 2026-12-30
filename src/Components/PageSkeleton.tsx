import { Page } from './ui';
import { cn } from '../Utils/cn';

const DETAIL =
  /^\/(pokemon|type|move|ability|item|berry|game|region|location|area|generation)\/|^\/guide\/[^/]+\/./;

const Block = ({ className }: { className: string }) => (
  <div
    className={cn(
      'rounded-row bg-line/60 motion-safe:animate-pulse',
      className
    )}
  />
);

/**
 * The outline of a page while it loads. index.html draws the same one before
 * the app has started, so keep the two alike.
 */
export default function PageSkeleton({ pathname }: { pathname: string }) {
  return (
    <div role="status" aria-label="Loading">
      <Page>
        {DETAIL.test(pathname) ? (
          <>
            <Block className="mb-4 size-11" />
            <Block className="h-96 rounded-frame" />
            <Block className="mt-8 h-11 w-full max-w-md" />
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Block className="h-48 rounded-frame" />
              <Block className="h-48 rounded-frame" />
            </div>
          </>
        ) : (
          <>
            <Block className="mt-3 mb-8 h-12 w-64 max-w-full" />
            <Block className="mb-5 h-20 rounded-frame sm:h-36" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <Block key={index} className="h-44 rounded-frame" />
              ))}
            </div>
          </>
        )}
      </Page>
    </div>
  );
}
