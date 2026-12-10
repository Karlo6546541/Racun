import { NextResponse } from "next/server";
import { guarded, bad } from "@/lib/http";
import { getDb } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const GET = guarded(async (req) => {
  const u = new URL(req.url);
  const from = new Date(u.searchParams.get("from") ?? ""), to = new Date(u.searchParams.get("to") ?? "");
  if (isNaN(+from) || isNaN(+to) || to <= from || +to - +from > 31 * 864e5) return bad("range");
  const { data, error } = await getDb().from("videos").select("slug,title,status,publish_at,youtube_id")
    .gte("publish_at", from.toISOString()).lt("publish_at", to.toISOString()).order("publish_at");
  if (error) throw error;
  return NextResponse.json({ videos: data });
});
