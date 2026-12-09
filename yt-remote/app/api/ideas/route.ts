import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const GET = guarded(async () => {
  const { data, error } = await getDb().from("ideas").select("*")
    .order("score", { ascending: false }).order("created_at", { ascending: false }).limit(200);
  if (error) throw error;
  return NextResponse.json({ ideas: data });
});
export const POST = guarded(async (req) => {
  const b = await body<{ title?: string; pillar?: string; score?: number }>(req);
  const title = String(b.title ?? "").trim().slice(0, 200);
  if (!title) return bad("title");
  const score = Math.max(0, Math.min(100, Math.round(Number(b.score ?? 50)) || 0));
  const { data, error } = await getDb().from("ideas")
    .insert({ title, pillar: b.pillar ? String(b.pillar).slice(0, 60) : null, score }).select().single();
  if (error) throw error;
  return NextResponse.json({ idea: data });
});
