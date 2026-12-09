import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JOB_TYPES, SLUG_RE, type JobType } from "./types.js";
import { config } from "./config.js";

const PROMPTS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "prompts");

/** Parametar ide u prompt kao JSON literal (dosljedno navodnici/escapeovi) i u ograničenoj duljini. */
export function renderTemplate(tpl: string, params: Record<string, unknown>): string {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => {
    const v = params[k];
    if (v === undefined || v === null) return "null";
    if (k === "slug" && !(typeof v === "string" && SLUG_RE.test(v))) throw new Error("Neispravan slug u payloadu");
    const s = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 1000) : v;
    return JSON.stringify(s);
  });
}

/** Zadnja linija oblika `RESULT: {json}` iz izlaza. */
export function parseResult(out: string): unknown {
  const line = out.split("\n").map((l) => l.trim()).reverse().find((l) => l.startsWith("RESULT:"));
  if (!line) throw new Error("Claude nije vratio liniju RESULT:");
  try { return JSON.parse(line.slice(7).trim()); } catch { throw new Error("RESULT: nije ispravan JSON"); }
}

/**
 * Pokreće `claude -p` s prompt datotekom iz worker/prompts/<type>.md.
 * Tip se provjerava po whitelisti; baza nikad ne daje naredbu, samo parametre.
 */
export async function runClaude(type: JobType, params: Record<string, unknown>, onOut: (s: string) => void): Promise<string> {
  if (!JOB_TYPES.includes(type)) throw new Error("Nepoznat tip joba");
  const tpl = await readFile(path.join(PROMPTS_DIR, `${type}.md`), "utf8");
  const prompt = renderTemplate(tpl, params);
  return new Promise((resolve, reject) => {
    const child = spawn(config.claudeBin, ["-p", ...config.claudeExtra], { cwd: config.workdir, stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    const timer = setTimeout(() => { child.kill("SIGKILL"); reject(new Error("Timeout: claude je prekinut")); }, config.jobTimeoutMs);
    child.stdout.on("data", (d) => { const s = String(d); out += s; onOut(s); });
    child.stderr.on("data", (d) => onOut(String(d)));
    child.on("error", (e) => { clearTimeout(timer); reject(e); });
    child.on("close", (code) => { clearTimeout(timer); code === 0 ? resolve(out) : reject(new Error(`claude izašao s kodom ${code}`)); });
    child.stdin.end(prompt);
  });
}
