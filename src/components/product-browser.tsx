import { Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import familyImages from '@/lib/family-images.json';
import { filterProducts, formatINR, primaryImage, type Product } from '@/lib/catalogue';
import { displayPhoto } from '@/lib/photo-url';
import { productContent } from '@/lib/product-content';
import { buildFamilies, familyPrice, type ProductFamily } from '@/lib/product-family';

const PAGE_SIZE = 50;

function familyImage(family: ProductFamily): string {
  const uploaded = family.options.find(o => o.product.images.length > 0)?.product;
  const isFoamRange = family.options.length > 1 && family.options[0]!.product.category === 'Foams';
  if (uploaded && !isFoamRange) return primaryImage(uploaded);
  return familyImages.includes(family.key) ? `/product-images/family/${family.key}.webp` : primaryImage(family.options[0]!.product);
}

function priceLabel(family: ProductFamily) {
  const { from, to, unit } = familyPrice(family);
  return <strong className="product-price">{from === to ? formatINR(from) : `${formatINR(from)} to ${formatINR(to)}`}{unit && <small> / {unit}</small>}</strong>;
}

function optionSummary({ options, optionName }: ProductFamily): string {
  const count = `${options.length} ${optionName === 'Pack' ? 'pack sizes' : 'sizes'}`;
  if (options[0]!.product.category === 'Foams') {
    const depths = options.map(o => Number(o.label.match(/(\d+) mm$/)?.[1])).filter(Boolean);
    const thin = Math.min(...depths), thick = Math.max(...depths);
    return `${count}, ${thin === thick ? thin : `${thin} to ${thick}`} mm thick`;
  }
  if (optionName === 'Sold by') return 'By the piece or full box';
  return options.length <= 3 ? options.map(o => o.label).join(', ') : `${count}, ${options[0]!.label} to ${options.at(-1)!.label}`;
}

export function ProductBrowser({ heading, products, items, add }: {
  heading: string;
  products: Product[]; // already scoped to the current category, or all products
  items: { slug: string; quantity: number }[];
  add: (slug: string, quantity?: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('Featured');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const searching = query.trim() !== '';
  const families = useMemo(() => {
    const matches = filterProducts(products, 'All products', query.trim());
    // A search is usually for one exact size, so show the matching products themselves.
    const list = searching ? matches.map(product => ({ key: product.slug, title: product.name, optionName: '', options: [{ product, label: '' }] })) : buildFamilies(matches);
    if (sort === 'Name: A to Z') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'Price: low to high') return [...list].sort((a, b) => familyPrice(a).from - familyPrice(b).from);
    if (sort === 'Price: high to low') return [...list].sort((a, b) => familyPrice(b).to - familyPrice(a).to);
    return list;
  }, [products, query, searching, sort]);

  return <section className="product-section page-width" id="collection">
    <div className="listing-head">
      <h1>{heading}</h1>
      <p>{searching ? `${families.length} ${families.length === 1 ? 'match' : 'matches'} for “${query.trim()}”` : families.length === products.length ? `${products.length} products` : `${products.length} products in ${families.length} ranges`}</p>
    </div>
    <div className="listing-tools">
      <div className="search-box"><Search size={18} /><input type="search" enterKeyHint="search" aria-label="Search products" placeholder="Search name, brand or size" value={query} onChange={e => { setQuery(e.target.value); setLimit(PAGE_SIZE); }} />{query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><X size={18} /></button>}</div>
      <label className="sort-control"><span>Sort</span><select aria-label="Sort products" value={sort} onChange={e => setSort(e.target.value)}><option>Featured</option><option>Price: low to high</option><option>Price: high to low</option><option>Name: A to Z</option></select><ChevronDown size={16} /></label>
    </div>
    <div className="product-grid">{families.slice(0, limit).map(family => {
      const first = family.options[0]!.product;
      const single = family.options.length === 1;
      const added = family.options.filter(o => items.some(i => i.slug === o.product.slug)).length;
      const content = productContent(first);
      return <article className="product-card" key={family.key}>
        <div className="product-visual"><Link to="/products/$slug" params={{ slug: first.slug }} aria-label={`View ${family.title}`} tabIndex={-1}><img src={displayPhoto(familyImage(family), 640)} alt="" loading="lazy" /></Link>{first.tag && <span className="product-tag">{first.tag}</span>}</div>
        <div className="product-info">
          <Link to="/products/$slug" params={{ slug: first.slug }}><h3>{family.title}</h3></Link>
          {priceLabel(family)}
          {single ? content && <p>{content.headline}</p> : <p>{optionSummary(family)}</p>}
          {single
            ? <Button variant="outline" className={added ? 'card-action is-added' : 'card-action'} aria-label={`Add ${family.title} to enquiry`} onClick={() => add(first.slug)}>{added ? <><Check /> Added</> : <><Plus /> Add</>}</Button>
            : <Button asChild variant="outline" className={added ? 'card-action is-added' : 'card-action'}><Link to="/products/$slug" params={{ slug: first.slug }}>{added ? <><Check /> {added} added</> : <>Choose size <ArrowRight /></>}</Link></Button>}
        </div>
      </article>;
    })}</div>
    {families.length === 0 && <div className="no-results"><Search /><h2>Nothing matches “{query}”</h2><p>Try a brand, a material, or just part of the size, like 72*35.</p><Button variant="outline" onClick={() => setQuery('')}>Clear search</Button></div>}
    {limit < families.length && <div className="load-more"><Button variant="outline" onClick={() => setLimit(limit + PAGE_SIZE)}>View more <Plus /></Button></div>}
  </section>;
}
