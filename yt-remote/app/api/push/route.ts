import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";
import { pushConfigured } from "@/lib/push";

export const dynamic = "force-dynamic";
/** Javni VAPID ključ ide klijentu preko API-ja (iza ključa), bez NEXT_PUBLIC varijabli. */
export const GET = guarded(async () =>
  NextResponse.json({ configured: pushConfigured(), publicKey: process.env.VAPID_PUBLIC_KEY ?? null }));

export const POST = guarded(async (req) => {
  const b = await body<{ endpoint?: string; keys?: { p256dh?: string; auth?: string } }>(req);
  if (!b.endpoint?.startsWith("https://") || !b.keys?.p256dh || !b.keys.auth) return bad("subscription");
  const { error } = await getDb().from("push_subscriptions")
    .upsert({ endpoint: b.endpoint, p256dh: b.keys.p256dh, auth: b.keys.auth });
  if (error) throw error;
  return NextResponse.json({ ok: true });
});
