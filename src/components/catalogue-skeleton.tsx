import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCatalogue } from '@/components/catalogue-shell';

export function CatalogueSkeleton() {
  return <div className="page-width product-section" role="status" aria-label="Loading catalogue">
    <div className="skeleton skeleton-title" />
    <div className="product-grid" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <div key={i}><div className="skeleton skeleton-photo" /><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line short" /></div>)}</div>
  </div>;
}

export function CatalogueError() {
  const { reload } = useCatalogue();
  return <div className="page-width no-results" role="alert"><h1>The catalogue did not load</h1><p>Check your connection and try again, or call us on <a href="tel:+919650452530">+91 96504 52530</a>.</p><Button onClick={reload}><RefreshCw /> Try again</Button></div>;
}
