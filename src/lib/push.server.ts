// Server-only: sends alerts to the phones and browsers that turned them on in /admin.
import webpush, { WebPushError } from "web-push";

export type PushMessage = { title: string; body: string; url: string; tag: string };

function configure(): boolean {
  const publicKey = process.env["VAPID_PUBLIC_KEY"];
  const privateKey = process.env["VAPID_PRIVATE_KEY"];
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails("https://dhawanfoams.vercel.app", publicKey, privateKey);
  return true;
}

export async function sendPush(message: PushMessage, onlyEndpoint?: string): Promise<number> {
  if (!configure()) return 0;
  const { sql } = await import("@/lib/db.server");
  const rows = onlyEndpoint
    ? await sql`select endpoint, subscription from push_subscriptions where endpoint = ${onlyEndpoint}`
    : await sql`select endpoint, subscription from push_subscriptions`;
  const results = await Promise.all(rows.map(async row => {
    try {
      await webpush.sendNotification(row["subscription"] as webpush.PushSubscription, JSON.stringify(message), { TTL: 86400, urgency: "high", timeout: 5000 });
      return true;
    } catch (error) {
      // The browser reports a removed app or a revoked permission as 404 or 410.
      if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410)) await sql`delete from push_subscriptions where endpoint = ${row["endpoint"]}`;
      else console.error("Push failed", error instanceof WebPushError ? error.statusCode : error);
      return false;
    }
  }));
  return results.filter(Boolean).length;
}
