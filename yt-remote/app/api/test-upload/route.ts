import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";
import { enqueue } from "@/lib/jobs";

/** Probni PRIVATNI upload od 5 s. Traži eksplicitan klik + potvrdu; odobrenje B upisuje se ovdje. */
export const POST = guarded(async (req) => {
  const { confirm } = await body<{ confirm?: boolean }>(req);
  if (confirm !== true) return bad("confirm_required", 428);
  const db = getDb();
  const slug = `probni-upload-${Date.now().toString(36)}`;
  const { data: v, error } = await db.from("videos").insert({
    slug, title: "Probni upload (privatno, 5 s)", status: "scheduled", is_test: true, thumb_choice: "A",
  }).select("id").single();
  if (error) throw error;
  await db.from("approvals").insert({ video_id: v.id, stage: "B", decision: "approved", note: "probni upload" });
  await enqueue("upload_video", { slug, test: true }, v.id, `upload:${v.id}`);
  return NextResponse.json({ ok: true, slug });
});
