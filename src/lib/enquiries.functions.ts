import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { formatINR, priceInfo } from "@/lib/catalogue";
import { quantityLabel } from "@/lib/price-edit";
import { ENQUIRY_STATUSES, readLines, type Enquiry, type EnquiryLine, type EnquiryStatus } from "@/lib/enquiry";

export const submitEnquiry = createServerFn({ method: "POST" })
  .validator(z.object({
    phone: z.string().regex(/^\+91[6-9]\d{9}$/, "Log in with your mobile number first."),
    name: z.string().trim().max(80),
    message: z.string().trim().max(500),
    items: z.array(z.object({ slug: z.string().max(200), quantity: z.number().int().min(1).max(100000) })).min(1).max(150),
  }))
  .handler(async ({ data }) => {
    const { sql } = await import("@/lib/db.server");
    // The public can call this, so stop one number, or a script, from flooding the inbox.
    const [recent] = await sql`select count(*) filter (where phone = ${data.phone})::int as mine, count(*)::int as everyone from enquiries where created_at > now() - interval '10 minutes'`;
    if ((recent!["mine"] as number) >= 5 || (recent!["everyone"] as number) >= 60) throw new Error("Too many enquiries at once. Please call us instead.");
    // Names and prices come from the database, never from the browser, and are kept with the
    // enquiry so a later price change does not alter what the customer asked for.
    const products = await sql`select slug, name, price from products where status = 'Published' and slug = any(${data.items.map(i => i.slug)})`;
    const lines: EnquiryLine[] = data.items.flatMap(item => {
      const product = products.find(p => p["slug"] === item.slug);
      return product ? [{ slug: item.slug, name: product["name"] as string, price: product["price"] as string, quantity: item.quantity }] : [];
    });
    if (lines.length === 0) throw new Error("These products are no longer available.");
    const total = lines.reduce((sum, line) => sum + priceInfo(line.price).amount * line.quantity, 0);
    const [row] = await sql`insert into enquiries (phone, name, message, items, grand_total) values (${data.phone}, ${data.name}, ${data.message}, ${sql.json(lines)}, ${total}) returning id`;
    const id = row!["id"] as string;
    try {
      const { sendPush } = await import("@/lib/push.server");
      const first = lines[0]!;
      await sendPush({
        title: `New enquiry, ${formatINR(total)}`,
        body: `${data.name || data.phone}: ${first.name}, ${quantityLabel(first.quantity, first.price)}${lines.length > 1 ? ` and ${lines.length - 1} more` : ""}`,
        url: `/admin?view=enquiries&enquiry=${id}`,
        tag: `enquiry-${id}`,
      });
    } catch (error) { console.error("Enquiry saved, but the alert failed", error); }
    return { id };
  });

export const listEnquiries = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().nullable() }))
  .handler(async ({ data }): Promise<Enquiry[]> => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sql } = await import("@/lib/db.server");
    const rows = await sql`select id, phone, name, message, status, admin_note, items, grand_total, created_at from enquiries order by created_at desc limit 300`;
    return rows.map(row => ({
      id: row["id"] as string, phone: row["phone"] as string, name: row["name"] as string, message: row["message"] as string,
      status: row["status"] as EnquiryStatus, adminNote: row["admin_note"] as string, items: readLines(row["items"]),
      total: Number(row["grand_total"]), createdAt: new Date(row["created_at"] as string).toISOString(),
    }));
  });

export const updateEnquiry = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().nullable(), id: z.string().uuid(), status: z.enum(ENQUIRY_STATUSES), adminNote: z.string().max(2000) }))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sql } = await import("@/lib/db.server");
    const rows = await sql`update enquiries set status = ${data.status}, admin_note = ${data.adminNote}, updated_at = now() where id = ${data.id} returning id`;
    if (rows.length === 0) throw new Error("This enquiry no longer exists.");
    return { ok: true as const };
  });
