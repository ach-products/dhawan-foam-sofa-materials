import { useEffect, useState } from 'react';
import { Download, MessageCircle, Send, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { Admin } from '@/components/admin/use-admin';
import { appSendLink, whatsappNumber, type Enquiry } from '@/lib/enquiry';
import { downloadFile } from '@/lib/download';
import { drawQuote, quoteForApp } from '@/lib/quote-image';

export function QuoteDialog({ admin, enquiry, whatsapp, onClose }: { admin: Admin; enquiry: Enquiry; whatsapp: string | null; onClose: () => void }) {
  const [quote, setQuote] = useState<{ file: File; url: string; direct: string | null } | null>(null);
  const [error, setError] = useState('');
  // Drawn once per opening. Later polling must not swap the file while it is being shared.
  const [sent, setSent] = useState(false);
  useEffect(() => {
    // An earlier message would cover the send button.
    admin.setToast(null);
    let url = '', open = true;
    async function draw() {
      const file = await drawQuote(enquiry, admin.products);
      const number = whatsappNumber(enquiry.phone);
      // Only the Android app can open one person's chat with a picture attached.
      const direct = number && whatsapp && /Android/.test(navigator.userAgent) ? await quoteForApp(file).then(image => appSendLink(number, image, whatsapp)).catch(() => null) : null;
      if (open) { url = URL.createObjectURL(file); setQuote({ file, url, direct }); }
    }
    draw().catch(err => { console.error(err); setError('The picture could not be made. You can still send the details as text.'); });
    return () => { open = false; URL.revokeObjectURL(url); };
  }, []);
  const canShare = !!quote && !!navigator.canShare?.({ files: [quote.file] });
  async function share() {
    try { await navigator.share({ files: [quote!.file] }); }
    catch (err) { if (!(err instanceof DOMException && err.name === 'AbortError')) setError('Sharing did not open. Download the picture and send it from your gallery.'); }
  }
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}><DialogContent className="ad-dialog"><DialogTitle>Estimate for {enquiry.name || enquiry.phone}</DialogTitle>
    <DialogDescription>{quote?.direct ? `Opens the WhatsApp chat of ${enquiry.phone} with this picture. Then tap send there.` : canShare ? `Tap Send picture, choose WhatsApp, then pick ${enquiry.name ? `${enquiry.name}, ` : ''}${enquiry.phone}.` : 'Download the picture, open the chat, then attach it.'}</DialogDescription>
    {quote ? <img className="ad-quote" src={quote.url} alt="Estimate with products, quantities and prices" /> : !error && <span className="skeleton ad-quote-loading" role="status" aria-label="Making the picture" />}
    {error && <p role="alert" className="ad-error">{error}</p>}
    {sent && <p className="ad-hint">Only text opened, without the picture? Install the new version of the Dhawan Admin app.</p>}
    <div className="ad-quote-actions">
      {quote?.direct && <Button asChild><a href={quote.direct} onClick={() => setSent(true)}><Send /> Send to {enquiry.phone}</a></Button>}
      {canShare && <Button variant={quote?.direct ? 'outline' : 'default'} onClick={() => void share()}>{quote?.direct ? <><Share2 /> Share</> : <><Send /> Send picture</>}</Button>}
      <Button variant={canShare || quote?.direct ? 'outline' : 'default'} disabled={!quote} onClick={() => downloadFile(quote!.file, quote!.file.name)}><Download /> Download</Button>
      {whatsapp && <Button asChild variant="outline"><a href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle /> Send as text</a></Button>}
    </div>
  </DialogContent></Dialog>;
}
