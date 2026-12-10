import { NextResponse } from "next/server";
import { guarded } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const GET = guarded(async () => {
  const { data, error } = await getDb().from("comments")
    .select("id,author,text,category,draft_reply,status,reply_state,videos(title,slug)")
    .in("status", ["new", "drafted", "approved"]).order("created_at", { ascending: true }).limit(100);
  if (error) throw error;
  return NextResponse.json({ comments: data });
});
