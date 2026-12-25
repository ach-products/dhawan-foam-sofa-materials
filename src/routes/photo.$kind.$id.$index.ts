import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/photo/$kind/$id/$index')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const index = Number(params.index);
        const { sql } = await import('@/lib/db.server');
        const rows = !Number.isInteger(index) || index < 0 ? []
          : params.kind === 'products' ? await sql`select images->>${index}::int as image from products where slug = ${params.id}`
          : params.kind === 'categories' ? await sql`select image from categories where name = ${params.id}`
          : [];
        const match = (rows[0]?.['image'] as string | undefined)?.match(/^data:(image\/(?:png|jpeg|webp|gif|avif));base64,(.+)$/);
        if (!match) return new Response('Not found', { status: 404 });
        return new Response(Buffer.from(match[2]!, 'base64'), {
          headers: { 'Content-Type': match[1]!, 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
        });
      },
    },
  },
});
