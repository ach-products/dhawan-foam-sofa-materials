import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCatalogue } from '@/components/catalogue-shell';
import { CatalogueError, CatalogueSkeleton } from '@/components/catalogue-skeleton';
import { CollectionTabs } from '@/components/collection-tabs';
import { SofaLayers } from '@/components/sofa-layers';
import { categorySlug, PLACEHOLDER_IMAGE } from '@/lib/catalogue';
import { displayPhoto } from '@/lib/photo-url';
import { categoryStockImage } from '@/lib/product-content';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'Dhawan Foam & Sofa Materials | Bulk Product Catalogue' }, { name: 'description', content: 'Explore foam qualities, sofa legs, fabrics, staple pins and adhesives for bulk supply at Dhawan Foam & Sofa Materials.' }, { property: 'og:title', content: 'Dhawan Foam & Sofa Materials | Product Catalogue' }, { property: 'og:description', content: 'Foams, sofa legs, fabrics, staple pins and adhesives. Explore the bulk materials collection.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Catalogue,
});

function Catalogue() {
  const { products, categories, loading, failed } = useCatalogue();
  if (loading) return <CatalogueSkeleton />;
  if (failed) return <CatalogueError />;
  return <>
    <section className="home-hero page-width">
      <div className="home-hero-copy">
        <h1>Everything that goes into a sofa</h1>
        <p>Foam, fabric, webbing, legs, pins and adhesive in one place, with the rate shown on every item.</p>
        <div className="home-hero-actions"><Button asChild><Link to="/products">See all {products.length} products <ArrowRight /></Link></Button><Button asChild variant="outline"><a href="tel:+919650452530">Call to order</a></Button></div>
      </div>
      <SofaLayers categories={categories} />
    </section>
    <section className="product-section page-width">
      <div className="section-heading"><div><h2>Shop by category</h2></div></div>
      <div className="product-grid">{categories.map(c => { const list = products.filter(p => p.category === c.name); const slug = categorySlug(c.name); return <article className="product-card category-card" key={c.name}>
        <Link className="product-visual category-visual" to="/category/$slug" params={{ slug }} aria-label={`Browse ${c.name}`}><img src={displayPhoto(c.image || categoryStockImage(c.name) || PLACEHOLDER_IMAGE, 640)} alt={c.name} loading="lazy" /></Link>
        <div className="product-info"><span>{list.length} products</span><Link className="category-name" to="/category/$slug" params={{ slug }}><h3>{c.name}</h3></Link><p>{c.description}</p><Link className="details-link" to="/category/$slug" params={{ slug }}>Browse {c.name.toLowerCase()} <ArrowRight size={13} /></Link></div>
      </article>; })}</div>
      <div className="load-more"><Button variant="outline" asChild><Link to="/products">View all {products.length} products <ArrowRight /></Link></Button></div>
    </section>
  </>;
}
