import "server-only";
import { getDb } from "./supabase-server";
import type { JobType } from "./constants";

/** Zadaje posao; isti idempotency_key ne stvara drugi posao dok prvi nije failed. */
export async function enqueue(type: JobType, payload: Record<string, unknown>, videoId: string | null, key?: string) {
  const db = getDb();
  if (key) {
    const { data: ex } = await db.from("jobs").select("id,status").eq("idempotency_key", key).maybeSingle();
    if (ex && ex.status !== "failed") return { id: ex.id as string, existing: true };
    if (ex) { // neuspjeli s istim ključem: oslobodi ključ pa zadaj novi
      await db.from("jobs").update({ idempotency_key: null }).eq("id", ex.id);
    }
  }
  const { data, error } = await db.from("jobs")
    .insert({ type, payload, video_id: videoId, idempotency_key: key ?? null }).select("id").single();
  if (error) throw error;
  return { id: data.id as string, existing: false };
}
