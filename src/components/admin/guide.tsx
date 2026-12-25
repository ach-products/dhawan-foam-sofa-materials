import { ChevronLeft } from 'lucide-react';

const STEPS = [
  ['Enquiry dekho', 'Enquiries kholo, customer par tap karo. Call ya WhatsApp wahin se karo.'],
  ['Status badlo', 'Baat ho gayi to Mark as called, order pakka to Confirm order.'],
  ['Estimate bhejo', 'Enquiry mein WhatsApp dabao, phir Send to. Us customer ki chat picture ke saath khulegi.'],
  ['Daam badlo', 'Products mein daam par tap karo, naya likho aur tick dabao.'],
  ['Kai daam ek saath', 'Select dabao, products chuno, phir Change prices.'],
  ['Naya product', 'Add dabao. Photo, naam, category aur daam bharo. Photo ko Crop bhi kar sakte ho.'],
  ['Excel se kai products', 'More mein Add products with Excel kholo. Sample sheet bharo aur wahi file chuno.'],
  ['Product chhupao', 'Daam ke paas wala switch band karo. Product delete nahi hota.'],
] as const;

export function GuideView({ onBack }: { onBack: () => void }) {
  return <>
    <button type="button" className="ad-back" onClick={onBack}><ChevronLeft size={20} /> Back</button>
    <h1>How to use this app</h1>
    <video className="ad-video" controls playsInline preload="metadata" poster="/guide/poster.jpg" src="/guide/dhawan-admin-guide.mp4" />
    <ol className="ad-guide">{STEPS.map(([title, text]) => <li key={title}><div><strong>{title}</strong><p>{text}</p></div></li>)}</ol>
  </>;
}
