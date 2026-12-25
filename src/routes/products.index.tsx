import { createFileRoute } from '@tanstack/react-router';
import { useCatalogue } from '@/components/catalogue-shell';
import { CatalogueError, CatalogueSkeleton } from '@/components/catalogue-skeleton';
import { CollectionTabs } from '@/components/collection-tabs';
import { ProductBrowser } from '@/components/product-browser';

export const Route = createFileRoute('/products/')({
  head: () => ({ meta: [{ title: 'All products | Dhawan Foam & Sofa Materials' }, { name: 'description', content: 'Browse the full Dhawan Foam & Sofa Materials catalogue.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: AllProducts,
});

function AllProducts() {
  const { products, categories, loading, items, add, failed } = useCatalogue();
  if (loading) return <CatalogueSkeleton />;
  if (failed) return <CatalogueError />;
  return <>
    <CollectionTabs categories={categories} products={products} active="all" />
    <ProductBrowser heading="All products" products={products} items={items} add={add} />
  </>;
}
