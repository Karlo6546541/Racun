import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";
import { sign } from "@/lib/storage";
import { SLUG_RE } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const GET = guarded<{ slug: string }>(async (_req, { slug }) => {
  if (!SLUG_RE.test(slug)) return bad("slug");
  const { data: v } = await getDb().from("videos").select("*").eq("slug", slug).maybeSingle();
  if (!v) return bad("video", 404);
  const shorts = Array.isArray(v.shorts) ? (v.shorts as string[]).slice(0, 3) : [];
  const [preview, thumbA, thumbB, ...sh] = await Promise.all([
    sign(v.preview_url), sign(v.thumb_a_url), sign(v.thumb_b_url), ...shorts.map((s) => sign(s)),
  ]);
  return NextResponse.json({
    video: { slug: v.slug, title: v.title, status: v.status, publish_at: v.publish_at, hook: v.hook,
      structure: v.structure, facts: v.facts, description: v.description, change_note: v.change_note,
      thumb_choice: v.thumb_choice, is_test: v.is_test },
    media: { preview, thumbA, thumbB, shorts: sh.filter(Boolean) },
  });
});

/** Pomak termina. Nije moguć kad je video već na YouTubeu (termin je tamo zadan; mijenja se u Studiju). */
export const PATCH = guarded<{ slug: string }>(async (req, { slug }) => {
  if (!SLUG_RE.test(slug)) return bad("slug");
  const { publish_at } = await body<{ publish_at?: string }>(req);
  const t = new Date(publish_at ?? "");
  if (isNaN(+t) || +t < Date.now() - 60_000) return bad("publish_at");
  const db = getDb();
  const { data: v } = await db.from("videos").select("id,youtube_id,status").eq("slug", slug).maybeSingle();
  if (!v) return bad("video", 404);
  if (v.youtube_id || v.status === "published") return bad("already_on_youtube", 409);
  const { error } = await db.from("videos").update({ publish_at: t.toISOString(), updated_at: new Date().toISOString() }).eq("id", v.id);
  if (error) throw error;
  return NextResponse.json({ ok: true });
});
