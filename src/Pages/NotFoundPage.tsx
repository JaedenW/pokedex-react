import { Link } from 'react-router';
import { useDocumentTitle } from '../Hooks/useDocumentTitle';
import { Page, buttonClass } from '../Components/ui';

export default function NotFoundPage() {
  useDocumentTitle('Not found');

  return (
    <Page>
      <div className="frame px-5 py-14 text-center">
        <h1 className="t-display text-link">
          404 <span className="sr-only">Page not found</span>
        </h1>
        <p className="mt-2 t-body text-muted">
          That page wandered off into the tall grass.
        </p>
        <Link to="/" className={buttonClass('accent', 'lg', 'mt-7')}>
          Back to the Pokédex
        </Link>
      </div>
    </Page>
  );
}
