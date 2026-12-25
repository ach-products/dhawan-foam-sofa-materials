import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { ArrowDownToLine, ArrowUpRight, Check, House, Layers3, LayoutGrid, Minus, Phone, Plus, Send, ShoppingBag, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { buildBill, categorySlug, formatINR, primaryImage, type Product } from '@/lib/catalogue';
import { displayPhoto } from '@/lib/photo-url';
import { quantityLabel } from '@/lib/price-edit';
import { getDemoPhone } from '@/lib/mock-auth';
import { submitEnquiry } from '@/lib/enquiries.functions';
import { listPublicProducts } from '@/lib/products.functions';
import { listCategories, type Category } from '@/lib/categories.functions';
import { AccountLink } from '@/components/account-link';
type Selection = { slug: string; quantity: number };
const CatalogueContext = createContext<{items: Selection[]; add: (slug: string, quantity?: number) => void; open: () => void; products: Product[]; categories: Category[]; loading: boolean; failed: boolean; reload: () => void}>({items:[], add:()=>{},open:()=>{},products:[],categories:[],loading:true,failed:false,reload:()=>{}});
export const useCatalogue = () => useContext(CatalogueContext);
export function CatalogueShell({children}: {children: ReactNode}) {
 const [items,setItems] = useState<Selection[]>([]);
 const [products,setProducts] = useState<Product[]>([]);
 const [categories,setCategories] = useState<Category[]>([]);
 const [loading,setLoading] = useState(true);
 const [isOpen,setOpen] = useState(false);
 const [submitting,setSubmitting] = useState(false);
 const [submitted,setSubmitted] = useState(false);
 const [failed,setFailed] = useState(false);
 const [name,setName] = useState('');
 const [message,setMessage] = useState('');
 const [sendError,setSendError] = useState('');
 async function reload() {
  setLoading(true);setFailed(false);
  for(let attempt=0;attempt<3;attempt++){
   try{const [p,c]=await Promise.all([listPublicProducts(),listCategories()]);setProducts(p);setCategories(c);setLoading(false);return;}
   catch(error){console.error(error);await new Promise(r=>setTimeout(r,800*(attempt+1)));}
  }
  setFailed(true);setLoading(false);
 }
 useEffect(() => { void reload(); }, []);
 function add(slug:string,quantity=1) {setSubmitted(false);setItems(prev => {const existing=prev.find(i=>i.slug===slug);return existing ? prev.map(i=>i.slug===slug?{...i,quantity:i.quantity+quantity}:i):[...prev,{slug,quantity}];});}
 const bill=buildBill(products,items);const totalQuantity=items.reduce((n,i)=>n+i.quantity,0);
 const onProductPage=useLocation({select:l=>/^\/products\/.+/.test(l.pathname)});
 function download() {const phone=getDemoPhone();const text='DHAWAN FOAM & SOFA MATERIALS — ESTIMATE\n'+`Date: ${new Date().toLocaleDateString('en-IN')}\nCustomer mobile: ${phone??'Not logged in'}\n\n`+bill.lines.map((l,n)=>`${n+1}. ${l.name}\n   ${quantityLabel(l.quantity,`${l.rate} / ${l.unit}`)} x ${formatINR(l.rate)} = ${formatINR(l.total)}`).join('\n')+`\n\nGRAND TOTAL: ${formatINR(bill.grandTotal)}\n`;const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='dhawan-estimate.txt';a.click();URL.revokeObjectURL(url);}
 async function submit() {
  const phone=getDemoPhone();
  if(!phone){setSendError('Log in with your mobile number first.');return;}
  setSubmitting(true);setSendError('');
  try{await submitEnquiry({data:{phone,name,message,items}});setSubmitted(true);setItems([]);setMessage('');}
  catch(error){console.error(error);setSendError('Your enquiry was not sent. Check your internet and try again, or call +91 96504 52530.');}
  finally{setSubmitting(false);}
 }
 return <CatalogueContext.Provider value={{items,add,open:()=>setOpen(true),products,categories,loading,failed,reload}}>
 <header className="site-header page-width"><Link to="/" className="brand" aria-label="Dhawan Foam & Sofa Materials home"><Layers3 strokeWidth={1.5}/><span>dhawan<span className="brand-small">FOAM & SOFA MATERIALS</span></span></Link><nav className="site-nav" aria-label="Site"><Link to="/" activeOptions={{exact:true}}>Categories</Link><Link to="/products" activeOptions={{exact:true}}>All products</Link></nav><div className="header-side"><a href="tel:+919650452530" className="contact-link"><Phone size={16}/> +91 96504 52530</a><AccountLink/><Button className="enquiry-button" aria-label={`Enquiry list, ${items.length} products`} onClick={()=>setOpen(true)}><ShoppingBag/> <span>Enquiry list</span>{items.length>0 && <b className="bag-count" key={totalQuantity}>{items.length}</b>}</Button></div></header>
 <main>{children}</main>
  <footer className="site-footer"><div className="page-width footer-grid"><div><strong>Dhawan Foam & Sofa Materials</strong><p>Foam, fabric, webbing, legs, pins and adhesive for sofa makers and repair workshops.</p></div><nav aria-label="Categories"><h2>Categories</h2><ul>{categories.map(c=><li key={c.name}><Link to="/category/$slug" params={{slug:categorySlug(c.name)}}>{c.name}</Link></li>)}</ul></nav><div><h2>Order by phone</h2><a className="footer-phone" href="tel:+919650452530">+91 96504 52530</a></div></div><div className="page-width footer-bottom"><span>© {new Date().getFullYear()} Dhawan Foam & Sofa Materials</span><Link to="/admin">Admin panel</Link></div></footer>
 {!onProductPage&&<nav className="mobile-bar" aria-label="Main"><Link to="/" activeOptions={{exact:true}}><House/>Home</Link><Link to="/products"><LayoutGrid/>Products</Link><a href="tel:+919650452530"><Phone/>Call</a><button type="button" onClick={()=>setOpen(true)}><ShoppingBag/>Enquiry{items.length>0&&<b key={totalQuantity}>{items.length}</b>}</button></nav>}
 <Dialog open={isOpen} onOpenChange={setOpen}><DialogContent className="enquiry-dialog"><DialogTitle className="text-2xl">Your enquiry list</DialogTitle><DialogDescription>Selected products and estimated quantities. Final specifications and pricing are subject to confirmation.</DialogDescription>{submitted&&items.length===0?<div className="empty-enquiry"><Check size={36} strokeWidth={1.5}/><p>Enquiry sent. We will call you on {getDemoPhone()} to confirm.</p><Button variant="outline" onClick={()=>setOpen(false)}>Done</Button></div>:items.length===0?<div className="empty-enquiry"><ShoppingBag size={36} strokeWidth={1}/><p>Your enquiry list is empty.</p><Button variant="outline" onClick={()=>setOpen(false)}>Explore the catalogue <ArrowUpRight/></Button></div>:<><div className="enquiry-items">{items.map(i=>{const p=products.find(pr=>pr.slug===i.slug);if(!p)return null;return <div key={i.slug} className="enquiry-item"><img src={displayPhoto(primaryImage(p),640)} alt={p.name}/><div><strong>{p.name}</strong><small className="enquiry-options">{quantityLabel(i.quantity,p.price)} at {p.price} → <b>{formatINR(i.quantity*(Number(p.price.replace(/[^\d.\/]/g,'').split('/')[0])||0))}</b></small><div className="quantity-control"><Button variant="ghost" size="icon" aria-label={`Decrease ${p.name}`} disabled={i.quantity<=1} onClick={()=>setItems(prev=>prev.map(s=>s.slug===i.slug?{...s,quantity:s.quantity-1}:s))}><Minus/></Button><input type="number" inputMode="numeric" min="1" max="100000" aria-label={`Quantity of ${p.name}`} value={i.quantity} onFocus={e=>e.target.select()} onChange={e=>{const quantity=Math.max(1,Math.min(100000,Math.floor(Number(e.target.value))||1));setItems(prev=>prev.map(s=>s.slug===i.slug?{...s,quantity}:s));}}/><Button variant="ghost" size="icon" aria-label={`Increase ${p.name}`} onClick={()=>add(i.slug,1)}><Plus/></Button></div></div><Button variant="ghost" size="icon" aria-label={`Remove ${p.name}`} onClick={()=>setItems(prev=>prev.filter(s=>s.slug!==i.slug))}><Trash2/></Button></div>})}</div><div className="flex justify-between border-t pt-3 text-lg font-semibold"><span>Grand total</span><span>{formatINR(bill.grandTotal)}</span></div><div className="enquiry-contact"><label>Your name (optional)<input autoComplete="name" maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label><label>Message (optional)<textarea rows={2} maxLength={500} value={message} onChange={e=>setMessage(e.target.value)}/></label></div>{sendError&&<p role="alert" className="login-error">{sendError}</p>}<div className="enquiry-actions"><Button onClick={submit} disabled={submitting}>{submitting?'Sending…':<><Send/> Submit enquiry</>}</Button><Button variant="outline" onClick={download}><ArrowDownToLine/> Download bill</Button></div><p className="text-xs text-muted-foreground">We call you to confirm price and delivery.</p></>}</DialogContent></Dialog>
 </CatalogueContext.Provider>;
}
