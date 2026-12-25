import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { categorySlug, type ProductCategory } from "@/lib/catalogue";
import { photoUrl, restorePhotos } from "@/lib/photo-url";

export type DbProduct = {
  slug: string;
  name: string;
  category: ProductCategory;
  type: string;
  images: string[];
  price: string;
  density: string;
  sizes: string;
  description: string;
  tag?: string;
  status: "Published" | "Draft";
  updated: string;
};

type ProductRow = {
  slug: string;
  name: string;
  category: string;
  type: string;
  images: unknown;
  price: string;
  density: string;
  sizes: string;
  description: string;
  tag: string | null;
  status: string;
  updated_at: string;
};

function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, " ");
}

function toDbProduct(row: ProductRow): DbProduct {
  return {
    slug: row.slug,
    name: row.name,
    category: row.category as ProductCategory,
    type: row.type,
    images: (row.images as (string | null)[]).map((image, i) => image ?? photoUrl("products", row.slug, i, row.updated_at)),
    price: row.price,
    density: row.density,
    sizes: row.sizes,
    description: row.description,
    ...(row.tag ? { tag: row.tag } : {}),
    status: row.status as "Published" | "Draft",
    updated: formatUpdated(row.updated_at),
  };
}

// Inline photos are far too heavy for a listing, so they come back as null and become URLs.
function listColumns(sql: typeof import("@/lib/db.server").sql) {
  return sql`slug, name, category, type, price, density, sizes, description, tag, status, updated_at,
    (select coalesce(jsonb_agg(case when left(v, 5) = 'data:' then null else v end order by i), '[]'::jsonb)
      from jsonb_array_elements_text(images) with ordinality as photo(v, i)) as images`;
}

export const listAllProducts = createServerFn({ method: "GET" })
  .validator((data: { token: string | null }) => data)
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sql } = await import("@/lib/db.server");
    const rows = (await sql`select ${listColumns(sql)} from products order by updated_at desc`) as unknown as ProductRow[];
    return rows.map(toDbProduct);
  });

// Public: only published products, for the live catalogue and product detail pages.
export const listPublicProducts = createServerFn({ method: "GET" }).handler(async () => {
  const { sql } = await import("@/lib/db.server");
  const rows = (await sql`select ${listColumns(sql)} from products where status = 'Published' order by name asc`) as unknown as ProductRow[];
  return rows.map(toDbProduct);
});

export const saveProduct = createServerFn({ method: "POST" })
  .validator((data: { product: DbProduct; originalSlug?: string; token: string | null }) => data)
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sql } = await import("@/lib/db.server");
    const { product, originalSlug } = data;

    if (!product.name.trim() || !product.slug.trim()) throw new Error("Product name and URL are required.");
    const categoryExists = await sql`select 1 from categories where name = ${product.category}`;
    if (categoryExists.length === 0) throw new Error("Choose a supported product category.");

    const clash = await sql`select 1 from products where slug = ${product.slug} and slug != ${originalSlug ?? ""}`;
    if (clash.length > 0) throw new Error("This product URL is already in use.");

    const current = originalSlug ? (await sql`select images, updated_at from products where slug = ${originalSlug}`)[0] : undefined;
    const images = restorePhotos(product.images, (current?.["images"] as string[] | undefined) ?? [], current?.["updated_at"] as Date | undefined);

    if (originalSlug) {
      await sql`
        update products set
          slug = ${product.slug}, name = ${product.name}, category = ${product.category}, type = ${product.type},
          images = ${sql.json(images)}, price = ${product.price}, density = ${product.density}, sizes = ${product.sizes},
          description = ${product.description}, tag = ${product.tag ?? null}, status = ${product.status}, updated_at = now()
        where slug = ${originalSlug}
      `;
    } else {
      await sql`
        insert into products (slug, name, category, type, images, price, density, sizes, description, tag, status)
        values (${product.slug}, ${product.name}, ${product.category}, ${product.type}, ${sql.json(images)}, ${product.price}, ${product.density}, ${product.sizes}, ${product.description}, ${product.tag ?? null}, ${product.status})
      `;
    }
    return { ok: true as const };
  });

export const deleteProducts = createServerFn({ method: "POST" })
  .validator((data: { slugs: string[]; token: string | null }) => data)
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sql } = await import("@/lib/db.server");
    await sql`delete from products where slug = any(${data.slugs})`;
    return { ok: true as const };
  });

// Price and visibility edits from the list, without sending the whole product and its photos.
export const updateProducts = createServerFn({ method: "POST" })
  .validator(z.object({
    token: z.string().nullable(),
    changes: z.array(z.object({ slug: z.string(), price: z.string().trim().regex(/^₹\d+(\.\d+)?( \/ .+)?$/, "Enter a price above zero.").max(80).optional(), status: z.enum(["Published", "Draft"]).optional() })).min(1).max(500),
  }))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sql } = await import("@/lib/db.server");
    await sql.begin(async tx => {
      for (const { slug, price, status } of data.changes) {
        const rows = await tx`update products set price = coalesce(${price ?? null}, price), status = coalesce(${status ?? null}, status), updated_at = now() where slug = ${slug} returning slug`;
        if (rows.length === 0) throw new Error("A product in this list was deleted. Reload and try again.");
      }
    });
    return { ok: true as const };
  });

// Adds many products from the Excel sheet. All are added or, if one fails, none.
export const importProducts = createServerFn({ method: "POST" })
  .validator(z.object({
    token: z.string().nullable(),
    products: z.array(z.object({
      name: z.string().trim().min(1).max(160), category: z.string(), price: z.string().trim().regex(/^₹\d+(\.\d+)?( \/ .+)?$/, "Enter a price above zero.").max(80),
      sizes: z.string().max(200), density: z.string().max(200), type: z.string().max(120), description: z.string().max(2000), status: z.enum(["Published", "Draft"]),
    })).min(1).max(500),
  }))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sql } = await import("@/lib/db.server");
    const added = await sql.begin(async tx => {
      const categories = new Set((await tx`select name from categories`).map(row => row["name"] as string));
      const existing = await tx`select slug, lower(name) as name from products`;
      const slugs = new Set(existing.map(row => row["slug"] as string)), names = new Set(existing.map(row => row["name"] as string));
      const rows = data.products.flatMap(product => {
        if (!categories.has(product.category)) throw new Error(`The category ${product.category} no longer exists. Reload and try again.`);
        // A second tap, or a retry after a lost reply, must not add the same products twice.
        if (names.has(product.name.toLowerCase())) return [];
        names.add(product.name.toLowerCase());
        const base = categorySlug(product.name);
        if (!base) throw new Error(`Use some English letters or numbers in the name ${product.name}.`);
        let slug = base;
        for (let n = 2; slugs.has(slug); n++) slug = `${base}-${n}`;
        slugs.add(slug);
        return [{ slug, ...product }];
      });
      if (rows.length) await tx`insert into products ${tx(rows, "slug", "name", "category", "type", "price", "density", "sizes", "description", "status")}`;
      return rows.length;
    });
    return { added };
  });
