"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { post } from "@/lib/api-client";
import { Btn, Card, Title, useFetch } from "@/components/ui";

type Resp = { video: { title: string; status: string; hook: string | null; structure: string[]; facts: { claim: string; source: string }[]; change_note: string | null } };

export default function OdobrenjeA() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data } = useFetch<Resp>(`/api/videos/${slug}`);
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [err, setErr] = useState("");
  const v = data?.video;

  const send = async (decision: "approved" | "changes") => {
    try { await post("/api/approvals", { slug, stage: "A", decision, note }); router.push("/odobrenja"); }
    catch { setErr("Nije uspjelo (video više nije na odobrenju A?)."); }
  };
  if (!v) return null;
  return (
    <div className="space-y-4">
      <Title>Odobrenje A</Title>
      <Card><p className="text-lg font-medium">{v.title}</p></Card>
      <Card><h2 className="mb-2 text-sm uppercase text-neutral-400">Hook</h2><p>{v.hook ?? "—"}</p></Card>
      <Card>
        <h2 className="mb-2 text-sm uppercase text-neutral-400">Struktura</h2>
        <ol className="list-decimal space-y-2 pl-5">{v.structure.map((s, i) => <li key={i}>{s}</li>)}</ol>
      </Card>
      <Card>
        <h2 className="mb-2 text-sm uppercase text-neutral-400">FACTS</h2>
        <table className="w-full text-left text-sm">
          <thead className="text-neutral-400"><tr><th className="pb-2 pr-2">Tvrdnja</th><th className="pb-2">Izvor</th></tr></thead>
          <tbody>
            {v.facts.map((f, i) => (
              <tr key={i} className="border-t border-neutral-800 align-top">
                <td className="py-2 pr-2">{f.claim}</td>
                <td className="break-all py-2">{/^https?:\/\//.test(f.source)
                  ? <a className="text-emerald-400 underline" href={f.source} target="_blank" rel="noopener noreferrer">{f.source}</a> : f.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {err && <p className="text-red-400" role="alert">{err}</p>}
      {asking ? (
        <div className="space-y-2">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} placeholder="Napomena za izmjene (engleski)"
            className="w-full rounded-lg border border-neutral-700 bg-neutral-900 p-3" />
          <Btn className="w-full" disabled={!note.trim()} onClick={() => send("changes")}>Pošalji napomenu</Btn>
          <Btn className="w-full" onClick={() => setAsking(false)}>Odustani</Btn>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Btn tone="primary" onClick={() => send("approved")}>Odobri</Btn>
          <Btn onClick={() => setAsking(true)}>Vrati s napomenom</Btn>
        </div>
      )}
    </div>
  );
}
