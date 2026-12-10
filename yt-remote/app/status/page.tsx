"use client";
import { useState } from "react";
import { post } from "@/lib/api-client";
import { Btn, Card, ConfirmSheet, Title, fmtDate, useFetch } from "@/components/ui";

type Job = { id: string; type: string; status: "queued" | "running" | "done" | "failed"; video_id: string | null; log: string; attempts: number; created_at: string; finished_at: string | null };
type Video = { id: string; slug: string; title: string; status: string; youtube_id: string | null; upload_state: string | null; is_test: boolean };

// Koraci po videu. „Glas i render” je jedan job (produce_video).
const STEPS: { label: string; type: string }[] = [
  { label: "Scenarij", type: "make_script" },
  { label: "Glas i render", type: "produce_video" },
  { label: "Shortsi", type: "render_shorts" },
  { label: "Upload", type: "upload_video" },
];
const ICON = { queued: "⏳", running: "▶️", done: "✅", failed: "❌" } as const;
const JOB_LABEL: Record<string, string> = { make_week: "Napravi tjedan", make_script: "Scenarij", produce_video: "Produkcija", render_shorts: "Shortsi", upload_video: "Upload", fetch_comments: "Dohvat komentara", draft_replies: "Prijedlozi odgovora", post_reply: "Slanje odgovora", analyze_channel: "Analiza kanala" };

function JobRow({ job, onRetry }: { job: Job; onRetry: () => void }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const retry = async () => {
    try { await post(`/api/jobs/${job.id}/retry`, {}); setErr(""); onRetry(); }
    catch { setErr("Ponovni pokušaj odbijen (za upload provjeri YouTube Studio)."); }
  };
  return (
    <div className="border-t border-neutral-800 py-2">
      <div className="flex items-center gap-2">
        <span aria-hidden>{ICON[job.status]}</span>
        <button onClick={() => setOpen(!open)} className="min-w-0 flex-1 text-left">{JOB_LABEL[job.type] ?? job.type}
          <span className="ml-2 text-xs text-neutral-500">pokušaji: {job.attempts}</span></button>
        {job.status === "failed" && <Btn onClick={retry}>Pokušaj ponovno</Btn>}
      </div>
      {err && <p className="text-sm text-red-400" role="alert">{err}</p>}
      {open && <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-black p-2 text-xs text-neutral-300">{job.log || "(nema loga)"}</pre>}
    </div>
  );
}

export default function Status() {
  const { data, reload } = useFetch<{ videos: Video[]; jobs: Job[] }>("/api/status", 5000);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState("");
  const latest = (vid: string, type: string) => data?.jobs.find((j) => j.video_id === vid && j.type === type);
  const general = data?.jobs.filter((j) => !j.video_id) ?? [];

  const testUpload = async () => {
    await post("/api/test-upload", { confirm: true });
    setConfirm(false); setMsg("Probni upload zadan (privatno, 5 s)."); reload();
  };

  return (
    <div className="space-y-4">
      <Title>Status</Title>
      {data?.videos.map((v) => (
        <Card key={v.id}>
          <p className="font-medium">{v.title}</p>
          <p className="mb-2 text-sm text-neutral-400">{v.status}{v.youtube_id ? ` · youtu.be/${v.youtube_id}` : ""}</p>
          {v.upload_state === "uploading" && !v.youtube_id &&
            <p className="mb-2 rounded bg-amber-900/50 p-2 text-sm">Upload je prekinut usred rada. Provjeri YouTube Studio prije bilo čega.</p>}
          <ul>{STEPS.map((s) => {
            const j = latest(v.id, s.type);
            return j ? <li key={s.type}><JobRow job={j} onRetry={reload} /></li>
              : <li key={s.type} className="border-t border-neutral-800 py-2 text-neutral-500">· {s.label}</li>;
          })}</ul>
        </Card>
      ))}
      {general.length > 0 && <Card><p className="mb-1 font-medium">Opći poslovi</p>
        {general.slice(0, 8).map((j) => <JobRow key={j.id} job={j} onRetry={reload} />)}</Card>}
      {data && data.videos.length === 0 && general.length === 0 && <p className="text-neutral-400">Još nema poslova.</p>}
      <Card>
        <p className="mb-2 font-medium">Probni upload</p>
        <p className="mb-3 text-sm text-neutral-400">Uploada video od 5 s kao PRIVATAN, da provjeriš vezu s YouTubeom.</p>
        <Btn className="w-full" onClick={() => setConfirm(true)}>Probni upload</Btn>
        {msg && <p className="mt-2 text-sm" role="status">{msg}</p>}
      </Card>
      <ConfirmSheet open={confirm} title="Pokrenuti probni upload?" confirmLabel="Da, uploadaj privatno" onConfirm={testUpload}
        onCancel={() => setConfirm(false)} text="Na tvoj YouTube kanal ide privatni video od 5 sekundi. Kasnije ga obriši u YouTube Studiju." />
    </div>
  );
}
