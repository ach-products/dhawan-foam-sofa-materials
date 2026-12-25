import { useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { Check, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cropImage, turnImage } from '@/lib/compress-image';

const SHAPES = [{ label: 'Square', aspect: 1 }, { label: 'Wide', aspect: 4 / 3 }, { label: 'Tall', aspect: 3 / 4 }];

export function CropDialog({ src, onClose, onDone }: { src: string; onClose: () => void; onDone: (photo: string) => void }) {
  const [photo, setPhoto] = useState(src);
  const [aspect, setAspect] = useState(1);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action: () => Promise<void>) {
    setBusy(true); setError('');
    try { await action(); } catch { setError('The photo could not be changed. Check your internet and try again.'); }
    setBusy(false);
  }
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}><DialogContent className="ad-dialog ad-crop"><DialogTitle>Crop photo</DialogTitle><DialogDescription>Drag to move. Pinch or use the slider to zoom.</DialogDescription>
    <div className="ad-crop-area"><Cropper image={photo} crop={crop} zoom={zoom} aspect={aspect} maxZoom={4} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setArea(pixels)} /></div>
    <label className="ad-crop-zoom">Zoom<input type="range" min={1} max={4} step={0.01} value={zoom} onChange={e => setZoom(Number(e.target.value))} /></label>
    <div className="ad-crop-row"><div className="ad-segment" role="group" aria-label="Shape">{SHAPES.map(s => <button key={s.label} type="button" aria-pressed={aspect === s.aspect} onClick={() => setAspect(s.aspect)}>{s.label}</button>)}</div>
      <Button type="button" variant="outline" disabled={busy} onClick={() => void run(async () => { setPhoto(await turnImage(photo)); setCrop({ x: 0, y: 0 }); setZoom(1); })}><RotateCw /> Turn</Button></div>
    {error && <p role="alert" className="ad-error">{error}</p>}
    <div className="ad-dialog-actions"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="button" disabled={busy || !area} onClick={() => void run(async () => onDone(await cropImage(photo, area!)))}><Check /> Use photo</Button></div>
  </DialogContent></Dialog>;
}
