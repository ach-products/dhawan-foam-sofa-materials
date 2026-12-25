import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { rightAddress } from '@/lib/old-links';

// Every address without a page of its own arrives here.
export const Route = createFileRoute('/$')({
  beforeLoad: ({ location }) => {
    const href = rightAddress(location.pathname);
    if (href) throw redirect({ href });
    throw notFound();
  },
});
