import { useState } from 'react';
import { Camera, Crop, ImagePlus, Star, X } from 'lucide-react';
import { CropDialog } from '@/components/admin/crop-dialog';
import { compressImage } from '@/lib/compress-image';

// The host rejects a request over 4.5 MB, so stop just before a save would fail.
const MAX_NEW = 4_000_000;

export function PhotoField({ images, onChange, single = false, fallback }: { images: string[]; onChange: (images: string[]) => void; single?: boolean; fallback?: string | undefined }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cropping, setCropping] = useState<number | null>(null);
  async function add(files: File[]) {
    if (!files.length) return;
    setBusy(true); setError('');
    let next = single ? [] : images;
    let added = 0;
    for (const file of files) {
      try {
        const photo = await compressImage(file);
        const size = [...next, photo].filter(p => p.startsWith('data:')).reduce((n, p) => n + p.length, 0);
        if (size > MAX_NEW) { setError('That is too many new photos at once. Save now, then add the rest.'); break; }
        next = single ? [photo] : [...next, photo];
        added++;
      } catch (err) { console.error('Photo not added', err); setError(err instanceof Error ? err.message : 'One photo could not be read. Try a JPG or PNG.'); }
    }
    if (added) onChange(next);
    setBusy(false);
  }
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => { const input = e.target; void add([...(input.files ?? [])]).finally(() => { input.value = ''; }); };
  return <div className="ad-photos">
    <div className="ad-photo-strip">
      {images.map((src, i) => <figure key={src.slice(-60) + i}>
        <img src={src} alt={`Photo ${i + 1}`} />
        {!single && (i === 0 ? <figcaption>Main photo</figcaption> : <button type="button" className="ad-photo-main" onClick={() => onChange([src, ...images.filter((_, n) => n !== i)])}><Star size={14} /> Make main</button>)}
        <button type="button" className="ad-photo-crop" aria-label={`Crop photo ${i + 1}`} onClick={() => setCropping(i)}><Crop size={16} /> Crop</button>
        <button type="button" className="ad-photo-remove" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(images.filter((_, n) => n !== i))}><X size={18} /></button>
      </figure>)}
      {!images.length && fallback && <figure className="is-fallback"><img src={fallback} alt="Picture shown now" /><figcaption>Shown until you add one</figcaption></figure>}
    </div>
    <div className="ad-photo-actions">
      <label className="ad-file"><Camera size={18} /> Take photo<input type="file" accept="image/*" capture="environment" disabled={busy} onChange={pick} /></label>
      <label className="ad-file"><ImagePlus size={18} /> From gallery<input type="file" accept="image/*" multiple={!single} disabled={busy} onChange={pick} /></label>
    </div>
    {busy && <p role="status" className="ad-hint">Adding your photo…</p>}
    {error && <p role="alert" className="ad-error">{error}</p>}
    {cropping !== null && images[cropping] && <CropDialog src={images[cropping]} onClose={() => setCropping(null)} onDone={photo => { onChange(images.map((p, i) => (i === cropping ? photo : p))); setCropping(null); }} />}
  </div>;
}
