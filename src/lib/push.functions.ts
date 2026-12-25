import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const token = z.string().nullable();
// Only real browser push services, so an alert can never be pointed at another address.
const endpoint = z.string().url().max(1000).refine(value => {
  const { protocol, hostname } = new URL(value);
  return protocol === "https:" && /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(hostname);
}, "This browser's alert service is not supported.");

export const getPushKey = createServerFn({ method: "GET" }).handler(async () => ({ key: process.env["VAPID_PUBLIC_KEY"] ?? null }));

export const savePushDevice = createServerFn({ method: "POST" })
  .validator(z.object({ token, device: z.string().max(200), subscription: z.object({ endpoint, keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) }) }))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sql } = await import("@/lib/db.server");
    await sql`insert into push_subscriptions (endpoint, subscription, device) values (${data.subscription.endpoint}, ${sql.json(data.subscription)}, ${data.device})
      on conflict (endpoint) do update set subscription = excluded.subscription, device = excluded.device`;
    return { ok: true as const };
  });

export const removePushDevice = createServerFn({ method: "POST" })
  .validator(z.object({ token, endpoint: z.string().max(1000) }))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sql } = await import("@/lib/db.server");
    await sql`delete from push_subscriptions where endpoint = ${data.endpoint}`;
    return { ok: true as const };
  });

export const sendTestPush = createServerFn({ method: "POST" })
  .validator(z.object({ token, endpoint: z.string().max(1000) }))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/lib/admin-auth.server");
    requireAdmin(data.token);
    const { sendPush } = await import("@/lib/push.server");
    return { sent: await sendPush({ title: "Alerts are working", body: "You will see new enquiries here.", url: "/admin?view=enquiries", tag: "test" }, data.endpoint) };
  });
