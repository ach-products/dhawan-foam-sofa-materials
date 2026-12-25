import { useRef, useState } from 'react';
import { displayPhoto } from '@/lib/photo-url';

export function PhotoGallery({ photos, name, tag, note }: { photos: string[]; name: string; tag?: string | undefined; note?: string | undefined }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  function show(index: number) {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  return <div className="detail-gallery">
    <div className="detail-photo">
      <div className="photo-track" ref={track} tabIndex={0} role="group" aria-label={`Photos of ${name}`} onScroll={e => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {photos.map((src, i) => <img key={src} src={displayPhoto(src, 1200)} alt={i === 0 ? name : `${name}, photo ${i + 1}`} loading={i === 0 ? 'eager' : 'lazy'} />)}
      </div>
      {tag && <span className="product-tag">{tag}</span>}
      {photos.length > 1 && <span className="photo-count" aria-hidden="true">{active + 1} / {photos.length}</span>}
    </div>
    {note && <p className="photo-note">{note}</p>}
    {photos.length > 1 && <div className="detail-thumbs">{photos.map((src, i) => <button key={src} type="button" className={i === active ? 'detail-thumb active' : 'detail-thumb'} aria-label={`Show photo ${i + 1}`} aria-current={i === active} onClick={() => show(i)}><img src={displayPhoto(src, 640)} alt="" /></button>)}</div>}
  </div>;
}
