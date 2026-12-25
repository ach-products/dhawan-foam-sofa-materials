import { useEffect, useState } from 'react';
import { Download, MessageCircle, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { Admin } from '@/components/admin/use-admin';
import type { Enquiry } from '@/lib/enquiry';
import { downloadFile } from '@/lib/download';
import { drawQuote } from '@/lib/quote-image';

export function QuoteDialog({ admin, enquiry, whatsapp, onClose }: { admin: Admin; enquiry: Enquiry; whatsapp: string | null; onClose: () => void }) {
  const [quote, setQuote] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState('');
  // Drawn once per opening. Later polling must not swap the file while it is being shared.
  useEffect(() => {
    let url = '', open = true;
    drawQuote(enquiry, admin.products).then(file => { if (open) { url = URL.createObjectURL(file); setQuote({ file, url }); } }).catch(err => { console.error(err); setError('The picture could not be made. You can still send the details as text.'); });
    return () => { open = false; URL.revokeObjectURL(url); };
  }, []);
  const canShare = !!quote && !!navigator.canShare?.({ files: [quote.file] });
  async function share() {
    try { await navigator.share({ files: [quote!.file] }); }
    catch (err) { if (!(err instanceof DOMException && err.name === 'AbortError')) setError('Sharing did not open. Download the picture and send it from your gallery.'); }
  }
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}><DialogContent className="ad-dialog"><DialogTitle>Estimate for {enquiry.name || enquiry.phone}</DialogTitle>
    <DialogDescription>{canShare ? `Tap Send picture, choose WhatsApp, then pick ${enquiry.name ? `${enquiry.name}, ` : ''}${enquiry.phone}.` : 'Download the picture, open the chat, then attach it.'}</DialogDescription>
    {quote ? <img className="ad-quote" src={quote.url} alt="Estimate with products, quantities and prices" /> : !error && <span className="skeleton ad-quote-loading" role="status" aria-label="Making the picture" />}
    {error && <p role="alert" className="ad-error">{error}</p>}
    <div className="ad-quote-actions">
      {canShare && <Button onClick={() => void share()}><Send /> Send picture</Button>}
      <Button variant={canShare ? 'outline' : 'default'} disabled={!quote} onClick={() => downloadFile(quote!.file, quote!.file.name)}><Download /> Download</Button>
      {whatsapp && <Button asChild variant="outline"><a href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle /> Send as text</a></Button>}
    </div>
  </DialogContent></Dialog>;
}
