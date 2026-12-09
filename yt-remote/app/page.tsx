"use client";
import { useState } from "react";
import { patch, post } from "@/lib/api-client";
import { Btn, Card, Title, useFetch } from "@/components/ui";

type Idea = { id: string; title: string; pillar: string | null; score: number; status: "new" | "approved" | "rejected" };
const LABEL = { new: "Nova", approved: "Odobrena", rejected: "Odbačena" } as const;

export default function Ideje() {
  const { data, reload } = useFetch<{ ideas: Idea[] }>("/api/ideas", 15000);
  const [msg, setMsg] = useState("");
  const [title, setTitle] = useState("");

  const setStatus = async (id: string, status: Idea["status"]) => { await patch(`/api/ideas/${id}`, { status }); reload(); };
  const makeWeek = async () => {
    const r = await post<{ existing?: boolean }>("/api/jobs", { type: "make_week" });
    setMsg(r.existing ? "Posao „Napravi tjedan” već čeka ili radi." : "Posao zadan. Laptop ga preuzima unutar 30 s.");
  };
  const add = async () => {
    if (!title.trim()) return;
    await post("/api/ideas", { title }); setTitle(""); reload();
  };
  const ideas = data?.ideas.filter((i) => i.status !== "rejected") ?? [];

  return (
    <div className="space-y-4">
      <Title>Ideje</Title>
      <Btn tone="primary" className="w-full" onClick={makeWeek}>Napravi tjedan</Btn>
      {msg && <p className="text-sm text-neutral-300" role="status">{msg}</p>}
      <div className="flex gap-2">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nova ideja (engleski)"
          className="min-w-0 flex-1 rounded-lg border border-neutral-700 bg-neutral-900 px-3" />
        <Btn onClick={add}>Dodaj</Btn>
      </div>
      {data && ideas.length === 0 && <p className="text-neutral-400">Nema ideja. Dodaj ih ili zadaj „Napravi tjedan”.</p>}
      <ul className="space-y-3">
        {ideas.map((i) => (
          <li key={i.id}>
            <Card>
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">{i.title}</p>
                <span className="shrink-0 rounded bg-neutral-800 px-2 py-1 text-sm">{i.score}</span>
              </div>
              <p className="mt-1 text-sm text-neutral-400">{i.pillar ?? "—"} · {LABEL[i.status]}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Btn tone={i.status === "approved" ? "primary" : "ghost"} onClick={() => setStatus(i.id, "approved")}>Odobri</Btn>
                <Btn onClick={() => setStatus(i.id, "rejected")}>Odbaci</Btn>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
