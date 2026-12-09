import { db } from "./db.js";

/** Sakuplja log joba i periodički ga upisuje u jobs.log (max ~200 kB). */
export class JobLog {
  private buf = "";
  private timer: NodeJS.Timeout;
  constructor(private jobId: string, initial = "") {
    this.buf = initial;
    this.timer = setInterval(() => void this.flush(), 5000);
  }
  add(s: string) {
    this.buf += s.endsWith("\n") ? s : s + "\n";
    if (this.buf.length > 200_000) this.buf = "…(skraćeno)…\n" + this.buf.slice(-150_000);
  }
  line(s: string) { this.add(`[${new Date().toISOString()}] ${s}`); }
  async flush() { await db.from("jobs").update({ log: this.buf }).eq("id", this.jobId); }
  async close() { clearInterval(this.timer); await this.flush(); }
}
