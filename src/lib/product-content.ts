// Representative pictures and selling points, derived from each product's own fields. A photo
// uploaded in /admin always wins over these pictures. Points may only state rate-list facts or
// general material knowledge: no warranties, test results or brand claims.
import pictureCounts from '@/lib/product-images.json';

type ContentProduct = { name: string; category: string; type: string; price: string; density: string; sizes: string };
export type ProductContent = { image: string | null; headline: string; points: string[] };

const img = (file: string) => `/product-images/${file}.jpg`;
const rupees = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const amountOf = (price: string) => Number(price.replace(/,/g, '').match(/\d+(\.\d+)?/)?.[0] ?? 0);
const inches = (s: string) => s.match(/(\d+(?:\.\d+)?)\s*"/)?.[1];

function foam(p: ContentProduct): ProductContent {
  const dims = p.sizes.match(/(\d+)×(\d+)×(\d+)/);
  const [length, width, thickness] = dims ? dims.slice(1).map(Number) as [number, number, number] : [0, 0, 0];
  const density = parseInt(p.density, 10);
  const seatPad = length > 0 && length < 30;
  const points: string[] = [];
  if (density >= 40) points.push('40 density: a firmer seat for sofas that are used all day');
  else if (density >= 32) points.push('32 density: medium-firm, a common choice for home sofa seats');
  if (dims) points.push(seatPad
    ? `Already cut to ${length} × ${width} inch, so there is no full sheet to cut down`
    : `Full ${length} × ${width} inch sheet, ${thickness} mm thick`);
  if (thickness >= 70) points.push('Thick enough to use as the main seat layer');
  else if (thickness >= 40) points.push('Suits backrests, or layering under a seat');
  else if (thickness > 0) points.push('Thin sheet for padding arms, backs and edges');
  return {
    image: img(seatPad ? 'foam-seat-pads' : 'foam-sheets'),
    headline: seatPad ? 'Ready-cut seat cushion size' : density >= 40 ? 'Firmer foam for daily-use seating' : 'Medium-firm foam for home sofas',
    points,
  };
}

function legs(p: ContentProduct): ProductContent {
  const text = `${p.name} ${p.sizes}`.toLowerCase();
  const finish = /rose/.test(text) ? 'rose' : /gold/.test(text) ? 'gold' : /black/.test(text) ? 'black' : /pvc/.test(text) ? 'pvc' : 'chrome';
  // These shapes have no matching picture yet, and a lookalike would mislead buyers.
  const image = /star|snake|pipe|kulfi/.test(text) ? null
    : /wire/.test(text) ? img(`leg-wire-${finish}`)
    : img(`leg-l-${finish}`);
  const height = inches(p.sizes);
  const label = { rose: 'Rose gold', gold: 'Golden', black: 'Black', pvc: 'PVC', chrome: /ss/.test(text) ? 'Stainless steel' : 'Chrome' }[finish];
  return {
    image,
    headline: `Set of 4 for ${rupees(amountOf(p.price) * 4)}`,
    points: [
      `${label}${height ? `, ${height} inch high` : ''}`,
      `Priced per leg: a set of 4 comes to ${rupees(amountOf(p.price) * 4)}`,
      finish === 'pvc' ? 'Plastic leg that will not rust on damp floors' : 'Lifts the sofa off the floor, which makes cleaning underneath easier',
    ],
  };
}

function adhesive(p: ContentProduct): ProductContent {
  const pack = p.sizes.match(/(\d+(?:\.\d+)?)\s*(litre|ml)/i);
  const litres = pack ? Number(pack[1]) / (/ml/i.test(pack[2]!) ? 1000 : 1) : 0;
  const spray = /spray|conastor/i.test(p.sizes);
  const perLitre = litres > 0 ? `${rupees(amountOf(p.price) / litres)} per litre` : '';
  const points = [spray ? 'Spray grade, for covering large foam faces quickly' : 'For upholstery and furniture workshop bonding'];
  if (perLitre) points.push(`Works out to ${perLitre} in this pack`);
  points.push(litres >= 4 ? 'Workshop pack, so you open fewer cans on big jobs' : 'Small pack, handy for repairs and single sofas');
  return { image: img('adhesive-can'), headline: perLitre ? `Works out to ${perLitre}` : points[0]!, points };
}

function fabric(p: ContentProduct): ProductContent {
  if (/piping/i.test(p.name)) {
    const rose = /rose/i.test(p.name);
    return {
      image: img(rose ? 'piping-rose' : 'piping-gold'),
      headline: `${rose ? 'Rose gold' : 'Golden'} edge finish for cushions`,
      points: ['Gives seams and cushion edges a clean, raised outline', `${rose ? 'Matches rose gold' : 'Matches golden'} sofa legs`, 'Sold by the metre, so you buy only what the job needs'],
    };
  }
  if (/taat/i.test(p.name)) return {
    image: null,
    headline: '72 inch wide jute cloth',
    points: ['Coarse jute cloth for covering webbing under the seat', '72 inch width covers a full sofa seat with fewer joins', 'Sold by the metre'],
  };
  const canvas = /canvas/i.test(p.name);
  return {
    image: img('fabric-cotton'),
    headline: canvas ? 'Strong 34 inch base cloth' : 'Budget cloth for linings and inner covers',
    points: [
      canvas ? 'Tough plain-weave cloth for sofa bases and undersides' : 'For linings, inner cushion covers and sofa undersides',
      `${rupees(amountOf(p.price))} a metre keeps the hidden parts of the job low-cost`,
      'Sold by the metre',
    ],
  };
}

function staple(p: ContentProduct): ProductContent {
  const boxed = /box/i.test(p.sizes);
  return {
    image: img('staple-pins'),
    headline: boxed ? 'Full box for workshops' : 'Single pack, no full box needed',
    points: [
      `Size ${p.density}: check that it matches your staple gun`,
      'Fixes fabric, lining and webbing to wooden frames',
      boxed ? 'Box rate for workshops that staple every day' : 'Buy by the piece for smaller jobs',
    ],
  };
}

function niwar(p: ContentProduct): ProductContent {
  const elastic = /elast/i.test(p.name);
  const width = inches(p.sizes);
  return {
    image: elastic ? null : img('webbing-jute'),
    headline: elastic ? 'Springy support for seats and backs' : 'Firm traditional seat support',
    points: [
      elastic ? 'Stretches and returns, so the seat has some spring' : 'Natural jute webbing with very little stretch',
      elastic && width ? `${width} inch wide` : 'Woven across the frame to hold the seat foam',
      'Sold by the metre',
    ],
  };
}

function fastener(p: ContentProduct): ProductContent {
  if (/screw/i.test(p.name)) {
    const length = inches(p.name);
    return { image: img('screws'), headline: 'Frame screws by the kilo', points: ['For joining sofa frames and fixing legs', ...(length ? [`${length} inch long`] : []), 'Sold by weight, which suits workshop use'] };
  }
  const tingle = /tingle/i.test(p.name);
  return {
    image: img('tacks'),
    headline: tingle ? 'Small tacks for fabric and webbing' : 'Workshop nails by the kilo',
    points: tingle
      ? ['Holds fabric, webbing and lining to the wooden frame', `${p.density} long`, 'Sold by the packet']
      : ['For everyday frame and upholstery work', 'Sold by weight, which suits workshop use'],
  };
}

function protector(p: ContentProduct): ProductContent {
  const size = p.sizes.match(/(\d+)×(\d+)/);
  return {
    image: img('mattress-protector'),
    headline: size ? `Fits a ${size[1]} × ${size[2]} inch mattress` : 'Mattress protector',
    points: [...(size ? [`Made for ${size[1]} × ${size[2]} inch mattresses`] : []), 'Helps keep dust and stains off the mattress', 'Costs far less than replacing a stained mattress'],
  };
}

const BUILDERS: Record<string, (p: ContentProduct) => ProductContent> = {
  Foams: foam, 'Sofa Legs': legs, Adhesives: adhesive, Fabrics: fabric, 'Staple Pins': staple, Niwar: niwar, Fasteners: fastener, Protectors: protector,
};
const CATEGORY_IMAGES: Record<string, string> = {
  Foams: 'foam-sheets', 'Sofa Legs': 'leg-wire-gold', Adhesives: 'adhesive-can', Fabrics: 'fabric-cotton', 'Staple Pins': 'staple-pins', Niwar: 'webbing-jute', Fasteners: 'screws', Protectors: 'mattress-protector',
};

// Branded pictures rendered per product, keyed by slug: /product-images/p/<slug>-<n>.webp
export function stockGallery(p: ContentProduct & { slug: string }): string[] {
  const count = (pictureCounts as Record<string, number>)[p.slug] ?? 0;
  if (count > 0) return Array.from({ length: count }, (_, i) => `/product-images/p/${p.slug}-${i + 1}.webp`);
  const image = productContent(p)?.image;
  return image ? [image] : [];
}
export function productContent(p: ContentProduct): ProductContent | null { return BUILDERS[p.category]?.(p) ?? null; }
export function categoryStockImage(name: string): string | null { const file = CATEGORY_IMAGES[name]; return file ? img(file) : null; }
