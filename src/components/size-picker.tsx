import { Link } from '@tanstack/react-router';
import type { FamilyOption } from '@/lib/product-family';

// Foam labels read "72×35 in, 50 mm": show the sheet once and its thicknesses as the choices.
export function SizePicker({ name, options, current }: { name: string; options: FamilyOption[]; current: string }) {
  const groups = new Map<string, { slug: string; label: string }[]>();
  for (const { product, label } of options) {
    const split = label.lastIndexOf(' in, ');
    const heading = split > 0 ? `${label.slice(0, split)} inch sheet` : '';
    groups.set(heading, [...(groups.get(heading) ?? []), { slug: product.slug, label: split > 0 ? label.slice(split + 5) : label }]);
  }
  return <div className="size-picker" role="group" aria-label={name}>
    <h2>{name}</h2>
    {[...groups].map(([heading, choices]) => <div key={heading}>
      {heading && <h3>{heading}</h3>}
      <div className="size-options">{choices.map(c => <Link key={c.slug} to="/products/$slug" params={{ slug: c.slug }} replace resetScroll={false} viewTransition={false} aria-current={c.slug === current ? 'true' : undefined}>{c.label}</Link>)}</div>
    </div>)}
  </div>;
}
