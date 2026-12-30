import { useLocation } from 'react-router';
import { closest } from '../data/ask';
import { useGameIndex } from '../data/load';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { getDisplayName } from '../Utils/text';
import { MonRow } from '../Components/kit';
import Link from '../Components/Link';
import { Page, buttonClass } from '../Components/ui';

export default function NotFoundPage() {
  useDocumentTitle('Not found');
  const { pathname } = useLocation();
  const every = useGameIndex(null);
  let word = pathname.split('/').filter(Boolean).at(-1) ?? '';
  try {
    word = decodeURIComponent(word);
  } catch {
    // a stray % is part of it
  }
  const near = closest(
    word,
    every.mons.map((mon) => mon.name),
    3
  ).flatMap((name) => every.mons.find((mon) => mon.name === name) ?? []);

  return (
    <Page>
      <h1 className="t-h1">There is no page here</h1>
      <p className="mt-2 t-body text-muted">
        {near.length
          ? `But “${getDisplayName(word)}” is close to:`
          : 'It may have been mistyped, or have wandered off into the tall grass.'}
      </p>
      <div className="mt-6 grid gap-2">
        {near.map((mon) => (
          <MonRow key={mon.id} mon={mon} />
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <Link
          to={`/ask?q=${encodeURIComponent(getDisplayName(word))}`}
          className={buttonClass('primary', 'md')}
        >
          Ask for it
        </Link>
        <Link to="/" className={buttonClass('secondary', 'md')}>
          Back to the start
        </Link>
      </div>
    </Page>
  );
}
