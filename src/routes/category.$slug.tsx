import { createFileRoute } from '@tanstack/react-router';
import { useCatalogue } from '@/components/catalogue-shell';
import { CatalogueError, CatalogueSkeleton } from '@/components/catalogue-skeleton';
import { MissingPage } from '@/components/missing-page';
import { CollectionTabs } from '@/components/collection-tabs';
import { ProductBrowser } from '@/components/product-browser';
import { categorySlug } from '@/lib/catalogue';

export const Route = createFileRoute('/category/$slug')({
  head: () => ({ meta: [{ title: 'Dhawan Foam & Sofa Materials' }, { name: 'description', content: 'Explore the Dhawan Foam & Sofa Materials catalogue.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { products, categories, loading, items, add, failed } = useCatalogue();
  if (loading) return <CatalogueSkeleton />;
  if (failed) return <CatalogueError />;
  const category = categories.find(c => categorySlug(c.name) === categorySlug(slug));
  if (!category) return <MissingPage title="This category is not in the shop" text="It may have been renamed or removed." />;
  const scoped = products.filter(p => p.category === category.name);
  return <>
    <CollectionTabs categories={categories} products={products} active={category.name} />
    <ProductBrowser key={category.name} heading={category.name} products={scoped} items={items} add={add} />
  </>;
}
