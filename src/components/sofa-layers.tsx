import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { categorySlug } from '@/lib/catalogue';

const LAYERS = [
  { key: 'fabric', category: 'Fabrics', role: 'Cover' },
  { key: 'foam', category: 'Foams', role: 'Seat and back' },
  { key: 'webbing', category: 'Niwar', role: 'Support' },
  { key: 'legs', category: 'Sofa Legs', role: 'Base' },
] as const;

export function SofaLayers({ categories }: { categories: { name: string }[] }) {
  const [open, setOpen] = useState(true);
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => { const timer = setTimeout(() => setOpen(false), 1100); return () => clearTimeout(timer); }, []);
  const layers = LAYERS.filter(layer => categories.some(c => c.name === layer.category));
  const show = (key: string | null) => { setActive(key); if (key) setOpen(true); };

  return <div className={`sofa-stage${open ? ' is-open' : ''}`} data-active={active ?? undefined}>
    <svg viewBox="0 0 480 440" role="img" aria-label="A sofa separated into its fabric cover, foam, webbing, frame and legs">
      <ellipse className="sofa-shadow" cx="240" cy="352" rx="176" ry="9" />
      <g className="sofa-layer layer-legs">
        {[88, 372].map(x => <path key={x} d={`M${x} 306h20l-5 42h-10z`} />)}
        {[168, 292].map(x => <path key={x} className="shade" d={`M${x} 306h20l-5 36h-10z`} />)}
      </g>
      <g className="sofa-layer layer-frame">
        <path className="shade" d="M96 168h14v112H96zM370 168h14v112h-14zM233 168h14v112h-14zM96 160h288v14H96z" />
        <rect x="70" y="278" width="340" height="28" rx="3" />
        <path className="grain" d="M84 288h120M230 296h150M300 286h90" />
      </g>
      <g className="sofa-layer layer-webbing">
        {[0, 1, 2, 3, 4, 5, 6].map(i => <rect key={i} x={98 + i * 42} y="262" width="32" height="15" rx="1" />)}
        <rect className="shade" x="92" y="267" width="296" height="5" />
      </g>
      <g className="sofa-layer layer-foam">
        <rect className="shade" x="98" y="146" width="138" height="88" rx="9" /><rect className="shade" x="244" y="146" width="138" height="88" rx="9" />
        <rect x="94" y="222" width="142" height="42" rx="7" /><rect x="244" y="222" width="142" height="42" rx="7" />
        <g className="pores">{[[112, 238], [134, 250], [158, 235], [186, 247], [214, 239], [262, 246], [288, 235], [312, 251], [340, 240], [368, 248]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" />)}</g>
      </g>
      <g className="sofa-layer layer-fabric">
        <path className="shade" d="M88 148q0-14 14-14h276q14 0 14 14v88H88z" />
        <path className="seam" d="M240 136v98" />
        <path className="shade" d="M225 214h30v56h-30z" />
        <rect x="86" y="216" width="153" height="52" rx="10" /><rect x="241" y="216" width="153" height="52" rx="10" />
        <path d="M46 206q0-20 21-20t21 20v100H52q-6 0-6-6zM392 206q0-20 21-20t21 20v94q0 6-6 6h-36z" />
        <rect x="86" y="266" width="308" height="40" />
        <path className="seam" d="M88 268h304M98 226h128M253 226h128" />
      </g>
    </svg>
    <ul className="sofa-parts">{layers.map(layer => <li key={layer.key}>
      <Link to="/category/$slug" params={{ slug: categorySlug(layer.category) }} onMouseEnter={() => show(layer.key)} onMouseLeave={() => show(null)} onFocus={() => show(layer.key)} onBlur={() => show(null)}>
        <i className={`swatch-${layer.key}`} /><span>{layer.category}<small>{layer.role}</small></span>
      </Link></li>)}</ul>
    <button type="button" className="sofa-toggle" aria-pressed={open} onClick={() => setOpen(!open)}>{open ? 'Put it together' : 'See what is inside'}</button>
  </div>;
}
