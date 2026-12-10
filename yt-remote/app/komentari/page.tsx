"use client";
import { useState } from "react";
import { patch, post } from "@/lib/api-client";
import { Btn, Card, ConfirmSheet, Title, useFetch } from "@/components/ui";
import { countWords, MAX_REPLY_WORDS, validReply } from "@/lib/words";

type C = { id: string; author: string | null; text: string; category: string | null; draft_reply: string | null; status: "new" | "drafted" | "approved"; reply_state: string | null; videos: { title: string } | null };
const CAT: Record<string, string> = { question: "pitanje", praise: "pohvala", criticism: "kritika", spam: "SPAM", abuse: "UVREDA", other: "ostalo" };

function Row({ c, onChange }: { c: C; onChange: () => void }) {
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState(c.draft_reply ?? "");
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState("");
  const flagged = c.category === "spam" || c.category === "abuse";
  const run = async (f: () => Promise<unknown>) => { try { await f(); setErr(""); setEdit(false); onChange(); } catch { setErr("Nije uspjelo."); setConfirm(false); } };

  return (
    <Card className={flagged ? "border-red-700" : ""}>
      <p className="text-xs text-neutral-400">{c.videos?.title ?? "—"} · {c.author ?? "?"}
        {c.category && <span className={`ml-2 rounded px-2 py-0.5 ${flagged ? "bg-red-700 text-white" : "bg-neutral-800"}`}>{CAT[c.category] ?? c.category}</span>}</p>
      <p className="mt-2 whitespace-pre-wrap">{c.text}</p>
      {c.status === "approved" ? <p className="mt-3 text-sm text-amber-400">Odobreno{c.reply_state === "posting" ? ": slanje prekinuto, provjeri YouTube" : ": laptop šalje odgovor"}.</p> : (
        <div className="mt-3 space-y-2">
          {edit ? (
            <>
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} className="w-full rounded-lg border border-neutral-700 bg-neutral-900 p-3" />
              <p className={`text-sm ${countWords(draft) > MAX_REPLY_WORDS ? "text-red-400" : "text-neutral-400"}`}>{countWords(draft)}/{MAX_REPLY_WORDS} riječi</p>
              <div className="grid grid-cols-2 gap-2">
                <Btn tone="primary" disabled={!validReply(draft)} onClick={() => run(() => patch(`/api/comments/${c.id}`, { draft_reply: draft }))}>Spremi</Btn>
                <Btn onClick={() => { setEdit(false); setDraft(c.draft_reply ?? ""); }}>Odustani</Btn>
              </div>
            </>
          ) : (
            <>
              <div className="rounded bg-neutral-950 p-3 text-sm">{c.draft_reply ?? <span className="text-neutral-500">Još nema prijedloga odgovora.</span>}</div>
              <div className={`grid gap-2 ${flagged ? "grid-cols-1" : "grid-cols-3"}`}>
                {!flagged && <Btn tone="primary" disabled={!c.draft_reply} onClick={() => setConfirm(true)}>Objavi</Btn>}
                {!flagged && <Btn onClick={() => setEdit(true)}>Uredi</Btn>}
                <Btn onClick={() => run(() => patch(`/api/comments/${c.id}`, { status: "skipped" }))}>Preskoči</Btn>
              </div>
            </>
          )}
        </div>
      )}
      {err && <p className="mt-2 text-sm text-red-400" role="alert">{err}</p>}
      <ConfirmSheet open={confirm} title="Objavi odgovor?" confirmLabel="Da, objavi odgovor" text={`„${c.draft_reply}”`}
        onConfirm={() => run(() => post(`/api/comments/${c.id}/send`, { confirm: true }))} onCancel={() => setConfirm(false)} />
    </Card>
  );
}

export default function Komentari() {
  const { data, reload } = useFetch<{ comments: C[] }>("/api/comments", 15000);
  const [msg, setMsg] = useState("");
  const fetchNow = async () => {
    const r = await post<{ existing?: boolean }>("/api/jobs", { type: "fetch_comments" });
    setMsg(r.existing ? "Dohvat već čeka ili radi." : "Dohvat zadan. Laptop ga preuzima unutar 30 s.");
  };
  return (
    <div className="space-y-4">
      <Title>Komentari</Title>
      <Btn className="w-full" onClick={fetchNow}>Dohvati nove komentare</Btn>
      {msg && <p className="text-sm text-neutral-300" role="status">{msg}</p>}
      {data && data.comments.length === 0 && <p className="text-neutral-400">Nema komentara za obradu.</p>}
      {data?.comments.map((c) => <Row key={c.id} c={c} onChange={reload} />)}
    </div>
  );
}
