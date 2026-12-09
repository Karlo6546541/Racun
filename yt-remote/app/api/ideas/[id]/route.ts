import { NextResponse } from "next/server";
import { guarded, bad, body } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";

export const PATCH = guarded<{ id: string }>(async (req, { id }) => {
  const { status } = await body<{ status?: string }>(req);
  if (status !== "approved" && status !== "rejected" && status !== "new") return bad("status");
  const { error } = await getDb().from("ideas").update({ status }).eq("id", id);
  if (error) throw error;
  return NextResponse.json({ ok: true });
});
