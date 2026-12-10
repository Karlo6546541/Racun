import webpush from "web-push";
import { db } from "./db.js";

let ready: boolean | null = null;
function init(): boolean {
  if (ready !== null) return ready;
  const { VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: sub } = process.env;
  ready = !!(pub && priv);
  if (ready) webpush.setVapidDetails(sub || "mailto:admin@example.com", pub!, priv!);
  else console.warn("VAPID ključevi nisu postavljeni: push se preskače.");
  return ready;
}

/** Push na sve pretplaćene uređaje. Greške nikad ne ruše job; mrtve pretplate (404/410) se brišu. */
export async function notify(title: string, body: string, url = "/"): Promise<void> {
  try {
    if (!init()) return;
    const { data } = await db.from("push_subscriptions").select("*");
    for (const s of data ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body, url }));
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      }
    }
  } catch (e) { console.error("notify:", (e as Error).message); }
}
