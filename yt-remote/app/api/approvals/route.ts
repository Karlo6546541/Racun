import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";
import { enqueue } from "@/lib/jobs";
import { SLUG_RE } from "@/lib/constants";

/**
 * Odobrenje A/B. Odobrenje B (objava) traži confirm:true, tj. drugi klik "Objavi sada?".
 * Samo ovdje (i u /api/test-upload) nastaje job upload_video.
 */
export const POST = guarded(async (req) => {
  const b = await body<{ slug?: string; stage?: string; decision?: string; note?: string; thumb?: string; confirm?: boolean }>(req);
  if (!b.slug || !SLUG_RE.test(b.slug)) return bad("slug");
  if (b.stage !== "A" && b.stage !== "B") return bad("stage");
  if (b.decision !== "approved" && b.decision !== "changes") return bad("decision");
  const note = b.note ? String(b.note).trim().slice(0, 1000) : null;
  if (b.decision === "changes" && !note) return bad("note");
  const db = getDb();
  const { data: v } = await db.from("videos").select("id,status").eq("slug", b.slug).maybeSingle();
  if (!v) return bad("video", 404);
  const expected = b.stage === "A" ? "awaiting_a" : "awaiting_b";
  if (v.status !== expected) return bad("wrong_state", 409);
  if (b.stage === "B" && b.decision === "approved") {
    if (b.confirm !== true) return bad("confirm_required", 428);
    if (b.thumb !== "A" && b.thumb !== "B") return bad("thumb");
  }

  const { error } = await db.from("approvals").insert({ video_id: v.id, stage: b.stage, decision: b.decision, note });
  if (error) throw error;

  if (b.stage === "A") {
    if (b.decision === "approved") {
      await db.from("videos").update({ status: "producing", change_note: null, updated_at: new Date().toISOString() }).eq("id", v.id);
      await enqueue("produce_video", { slug: b.slug }, v.id, `produce:${v.id}`);
    } else {
      await db.from("videos").update({ status: "scripting", change_note: note, updated_at: new Date().toISOString() }).eq("id", v.id);
      await enqueue("make_script", { slug: b.slug, note }, v.id);
    }
  } else if (b.decision === "approved") {
    await db.from("videos").update({ status: "scheduled", thumb_choice: b.thumb, updated_at: new Date().toISOString() }).eq("id", v.id);
    await enqueue("upload_video", { slug: b.slug }, v.id, `upload:${v.id}`);
  } else {
    await db.from("videos").update({ status: "producing", change_note: note, updated_at: new Date().toISOString() }).eq("id", v.id);
    await enqueue("produce_video", { slug: b.slug, note }, v.id);
  }
  return NextResponse.json({ ok: true });
});
