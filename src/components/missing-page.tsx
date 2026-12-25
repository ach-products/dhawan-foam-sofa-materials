import { Link } from '@tanstack/react-router';
import { SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function MissingPage({ title = 'This page is not here', text = 'The link may be old or typed wrongly. Everything in the shop is one tap away.' }: { title?: string; text?: string }) {
  return <div className="missing-page">
    <SearchX size={36} strokeWidth={1.5} /><h1>{title}</h1><p>{text}</p>
    <div><Button asChild><Link to="/products">See all products</Link></Button><Button asChild variant="outline"><Link to="/">Go to home</Link></Button></div>
    <p>Need help? <a href="tel:+919650452530">Call +91 96504 52530</a></p>
  </div>;
}
