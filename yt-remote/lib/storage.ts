import "server-only";
import { getDb } from "./supabase-server";

/** "bucket/putanja" -> potpisani URL (1 h). http(s) vrijednosti prolaze nepromijenjene. */
export async function sign(path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const i = path.indexOf("/");
  if (i < 1) return null;
  const { data } = await getDb().storage.from(path.slice(0, i)).createSignedUrl(path.slice(i + 1), 3600);
  return data?.signedUrl ?? null;
}
