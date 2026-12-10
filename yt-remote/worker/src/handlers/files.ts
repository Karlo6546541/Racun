import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { uploadToStorage } from "../db.js";

const MAX_BYTES = 50 * 1024 * 1024; // zadani limit Supabase Storagea (free)
const TYPES: Record<string, string> = { ".mp4": "video/mp4", ".png": "image/png", ".jpg": "image/jpeg", ".md": "text/markdown", ".json": "application/json" };

export const outDir = (slug: string) => path.join(config.workdir, "out", slug);

/** Učitaj datoteku iz out/<slug>/ i pošalji u Storage; vrati "bucket/putanja". */
export async function storeFile(slug: string, rel: string, bucket: "previews" | "thumbs", remote: string): Promise<string> {
  const file = path.join(outDir(slug), rel);
  let size: number;
  try { size = (await stat(file)).size; } catch { throw new Error(`Nedostaje ${file}`); }
  if (size > MAX_BYTES) throw new Error(`${rel} je ${(size / 1048576).toFixed(0)} MB; limit je 50 MB (smanji bitrate/rezoluciju pregleda).`);
  return uploadToStorage(bucket, `${slug}/${remote}`, await readFile(file), TYPES[path.extname(file)] ?? "application/octet-stream");
}
