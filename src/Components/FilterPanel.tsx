import React, { type ReactNode } from 'react';
import { cn } from '../Utils/cn';
import { FilterIcon } from './Icons';
import { Panel, ResultCount, buttonClass } from './ui';

/**
 * The search box and filters above a list. On phones the filters fold away, so
 * the list itself starts on the first screen.
 */
export default function FilterPanel({
  search,
  active = 0,
  count,
  action,
  children,
}: {
  search: ReactNode;
  /** How many filters are on, shown on the button while they are hidden */
  active?: number;
  /** How much is listed, when the list doesn't say so itself */
  count?: ReactNode;
  /** Shown beside the count (whose full figure is under the page's title), e.g. a way to clear the filters */
  action?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  return (
    <Panel className="mb-5" bodyClassName="max-sm:p-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 sm:min-w-52">{search}</div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
          className={cn(
            buttonClass(active ? 'primary' : 'secondary', 'md'),
            'px-3 sm:hidden'
          )}
        >
          <FilterIcon className="size-5" />
          Filters{active > 0 && ` (${active})`}
        </button>
        <div
          id={id}
          className={cn(
            'w-full flex-wrap items-center gap-3 sm:contents',
            open ? 'flex' : 'hidden'
          )}
        >
          {children}
        </div>
        {count && (
          <div
            className={cn(
              'flex w-full items-center justify-between gap-3',
              !active && !action && !open && 'max-sm:sr-only'
            )}
          >
            <ResultCount>{count}</ResultCount>
            {action}
          </div>
        )}
      </div>
    </Panel>
  );
}
