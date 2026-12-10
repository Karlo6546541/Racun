import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";
import { validateSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const GET = guarded(async () => {
  const { data, error } = await getDb().from("settings").select("key,value");
  if (error) throw error;
  return NextResponse.json({ settings: Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) });
});
export const PUT = guarded(async (req) => {
  const b = await body<Record<string, unknown>>(req);
  const rows: { key: string; value: unknown }[] = [];
  for (const [k, v] of Object.entries(b)) {
    const ok = validateSetting(k, v);
    if (ok === undefined) return bad(k);
    rows.push({ key: k, value: ok });
  }
  if (!rows.length) return bad("empty");
  const { error } = await getDb().from("settings").upsert(rows);
  if (error) throw error;
  return NextResponse.json({ ok: true });
});
