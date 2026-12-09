"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { post } from "@/lib/api-client";
import { Btn, Card, ConfirmSheet, Title, fmtDate, useFetch } from "@/components/ui";

type Resp = {
  video: { title: string; publish_at: string | null; description: string | null; is_test: boolean };
  media: { preview: string | null; thumbA: string | null; thumbB: string | null; shorts: string[] };
};

export default function OdobrenjeB() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data } = useFetch<Resp>(`/api/videos/${slug}`);
  const [thumb, setThumb] = useState<"A" | "B">("A");
  const [confirm, setConfirm] = useState(false);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  if (!data) return null;
  const { video: v, media: m } = data;

  const publish = async () => {
    try { await post("/api/approvals", { slug, stage: "B", decision: "approved", thumb, confirm: true }); router.push("/status"); }
    catch { setErr("Nije uspjelo."); setConfirm(false); }
  };
  const changes = async () => {
    try { await post("/api/approvals", { slug, stage: "B", decision: "changes", note }); router.push("/odobrenja"); }
    catch { setErr("Nije uspjelo."); }
  };

  return (
    <div className="space-y-4">
      <Title>Odobrenje B</Title>
      {m.preview ? <video src={m.preview} controls playsInline preload="metadata" className="w-full rounded-lg bg-black" /> : <Card>Pregled još nije dostupan.</Card>}
      <Card><p className="text-lg font-medium">{v.title}</p><p className="mt-1 text-sm text-neutral-400">Termin: {fmtDate(v.publish_at)}</p></Card>
      <Card>
        <h2 className="mb-2 text-sm uppercase text-neutral-400">Thumbnail</h2>
        <div className="grid grid-cols-2 gap-2">
          {(["A", "B"] as const).map((k) => {
            const src = k === "A" ? m.thumbA : m.thumbB;
            return (
              <button key={k} onClick={() => setThumb(k)} aria-pressed={thumb === k}
                className={`overflow-hidden rounded-lg border-2 p-0 ${thumb === k ? "border-emerald-500" : "border-neutral-700"}`}>
                {src ? <img src={src} alt={`Thumbnail ${k}`} className="aspect-video w-full object-cover" /> : <span className="block aspect-video bg-neutral-800" />}
                <span className="block py-2 text-center">{k}{thumb === k ? " ✓" : ""}</span>
              </button>
            );
          })}
        </div>
      </Card>
      <Card>
        <h2 className="mb-2 text-sm uppercase text-neutral-400">Shortsi ({m.shorts.length}/3)</h2>
        <div className="grid grid-cols-3 gap-2">
          {m.shorts.map((s, i) => <video key={i} src={s} controls playsInline preload="metadata" className="aspect-[9/16] w-full rounded bg-black object-cover" />)}
        </div>
      </Card>
      <Card><h2 className="mb-2 text-sm uppercase text-neutral-400">Opis</h2><p className="whitespace-pre-wrap text-sm">{v.description ?? "—"}</p></Card>
      {err && <p className="text-red-400" role="alert">{err}</p>}
      {asking ? (
        <div className="space-y-2">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} placeholder="Napomena za izmjene (engleski)"
            className="w-full rounded-lg border border-neutral-700 bg-neutral-900 p-3" />
          <Btn className="w-full" disabled={!note.trim()} onClick={changes}>Pošalji napomenu</Btn>
          <Btn className="w-full" onClick={() => setAsking(false)}>Odustani</Btn>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Btn tone="primary" onClick={() => setConfirm(true)}>Objavi</Btn>
          <Btn onClick={() => setAsking(true)}>Vrati s napomenom</Btn>
        </div>
      )}
      <ConfirmSheet open={confirm} title="Objavi sada?" confirmLabel="Da, objavi" onConfirm={publish} onCancel={() => setConfirm(false)}
        text={`„${v.title}” — thumbnail ${thumb}, termin ${fmtDate(v.publish_at)}. Laptop će video uploadati na YouTube.`} />
    </div>
  );
}
