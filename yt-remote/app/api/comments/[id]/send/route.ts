import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";
import { enqueue } from "@/lib/jobs";
import { validReply } from "@/lib/words";

/** Slanje odgovora: traži confirm:true ("Objavi odgovor?"). Odobrenje 'reply' upisuje se ovdje; worker ga provjerava. */
export const POST = guarded<{ id: string }>(async (req, { id }) => {
  const { confirm } = await body<{ confirm?: boolean }>(req);
  if (confirm !== true) return bad("confirm_required", 428);
  const db = getDb();
  const { data: c } = await db.from("comments").select("id,video_id,status,category,draft_reply").eq("id", id).maybeSingle();
  if (!c) return bad("comment", 404);
  if (c.status !== "drafted" || !c.draft_reply || !validReply(c.draft_reply)) return bad("not_ready", 409);
  if (c.category === "spam" || c.category === "abuse") return bad("flagged", 409);
  const { data: upd } = await db.from("comments").update({ status: "approved" }).eq("id", id).eq("status", "drafted").select("id");
  if (!upd?.length) return bad("not_ready", 409);
  const { error } = await db.from("approvals").insert({ comment_id: id, stage: "reply", decision: "approved" });
  if (error) throw error;
  await enqueue("post_reply", { comment_id: id }, c.video_id, `reply:${id}`);
  return NextResponse.json({ ok: true });
});
