import { NextResponse } from "next/server";
import { guarded } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";
import { OFFLINE_AFTER_MS } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const GET = guarded(async () => {
  const { data } = await getDb().from("worker_status").select("last_seen").eq("id", 1).maybeSingle();
  const last = data?.last_seen ? new Date(data.last_seen).getTime() : 0;
  return NextResponse.json({ ok: true, worker: { last_seen: data?.last_seen ?? null, online: Date.now() - last < OFFLINE_AFTER_MS } });
});
