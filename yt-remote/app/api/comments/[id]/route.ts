import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";
import { validReply } from "@/lib/words";

/** Uredi nacrt odgovora ili preskoči komentar. Odobren komentar (čeka slanje) se više ne mijenja. */
export const PATCH = guarded<{ id: string }>(async (req, { id }) => {
  const b = await body<{ draft_reply?: string; status?: string }>(req);
  const db = getDb();
  const { data: c } = await db.from("comments").select("status").eq("id", id).maybeSingle();
  if (!c) return bad("comment", 404);
  if (c.status !== "new" && c.status !== "drafted") return bad("locked", 409);
  const upd: Record<string, unknown> = {};
  if (b.status === "skipped") upd.status = "skipped";
  else if (typeof b.draft_reply === "string") {
    if (!validReply(b.draft_reply)) return bad("draft_reply");
    upd.draft_reply = b.draft_reply.trim(); upd.status = "drafted";
  } else return bad("empty");
  const { error } = await db.from("comments").update(upd).eq("id", id).in("status", ["new", "drafted"]);
  if (error) throw error;
  return NextResponse.json({ ok: true });
});
