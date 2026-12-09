import "dotenv/config";
import os from "node:os";
import path from "node:path";

const expand = (p: string) => (p.startsWith("~") ? path.join(os.homedir(), p.slice(1)) : path.resolve(p));
function need(name: string): string {
  const v = process.env[name];
  if (!v) { console.error(`Nedostaje ${name} u worker/.env`); process.exit(1); }
  return v;
}
export const config = {
  supabaseUrl: need("SUPABASE_URL"),
  serviceKey: need("SUPABASE_SERVICE_ROLE_KEY"),
  workdir: expand(process.env.WORKDIR || "~/moj-video"),
  claudeBin: process.env.CLAUDE_BIN || "claude",
  claudeExtra: (process.env.CLAUDE_EXTRA_ARGS || "").split(/\s+/).filter(Boolean),
  pollMs: Math.max(5, Number(process.env.POLL_SECONDS || 30)) * 1000,
  jobTimeoutMs: Math.max(1, Number(process.env.JOB_TIMEOUT_MINUTES || 45)) * 60_000,
  ytClientSecret: expand(process.env.YT_CLIENT_SECRET || "./client_secret.json"),
  ytToken: expand(process.env.YT_TOKEN || "./token.json"),
  ffmpeg: process.env.FFMPEG_BIN || "ffmpeg",
};
