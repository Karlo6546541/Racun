"use client";
import { useMemo, useState } from "react";
import { patch } from "@/lib/api-client";
import { Btn, Card, Title, useFetch } from "@/components/ui";

type V = { slug: string; title: string; status: string; publish_at: string; youtube_id: string | null };
const DAY = 864e5;

function mondayOf(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
const toLocalInput = (iso: string) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

function Item({ v, onChange }: { v: V; onChange: () => void }) {
  const [err, setErr] = useState("");
  const locked = !!v.youtube_id || v.status === "published";
  const move = async (iso: string) => {
    try { await patch(`/api/videos/${v.slug}`, { publish_at: iso }); setErr(""); onChange(); }
    catch { setErr("Pomak nije prihvaćen (termin mora biti u budućnosti)."); }
  };
  const shift = (days: number) => move(new Date(+new Date(v.publish_at) + days * DAY).toISOString());
  return (
    <div className="border-t border-neutral-800 py-3">
      <p className="font-medium">{v.title}</p>
      <p className="text-sm text-neutral-400">{new Date(v.publish_at).toLocaleTimeString("hr-HR", { timeStyle: "short" })} · {v.status}</p>
      {locked ? <p className="mt-1 text-sm text-amber-400">Već na YouTubeu: termin mijenjaj u YouTube Studiju.</p> : (
        <div className="mt-2 space-y-2">
          <div className="grid grid-cols-2 gap-2"><Btn onClick={() => shift(-1)}>−1 dan</Btn><Btn onClick={() => shift(1)}>+1 dan</Btn></div>
          <input type="datetime-local" defaultValue={toLocalInput(v.publish_at)} aria-label="Novi termin"
            onChange={(e) => e.target.value && move(new Date(e.target.value).toISOString())}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3" />
        </div>
      )}
      {err && <p className="mt-1 text-sm text-red-400" role="alert">{err}</p>}
    </div>
  );
}

export default function Kalendar() {
  const [offset, setOffset] = useState(0);
  const start = useMemo(() => new Date(+mondayOf(new Date()) + offset * 7 * DAY), [offset]);
  const end = new Date(+start + 7 * DAY);
  const { data, reload } = useFetch<{ videos: V[] }>(`/api/calendar?from=${start.toISOString()}&to=${end.toISOString()}`);
  const days = Array.from({ length: 7 }, (_, i) => new Date(+start + i * DAY));
  const fmt = (d: Date) => d.toLocaleDateString("hr-HR", { weekday: "long", day: "numeric", month: "numeric" });

  return (
    <div className="space-y-4">
      <Title>Kalendar</Title>
      <div className="grid grid-cols-3 items-center gap-2">
        <Btn onClick={() => setOffset(offset - 1)} aria-label="Prethodni tjedan">←</Btn>
        <Btn onClick={() => setOffset(0)} className="text-sm">Ovaj tjedan</Btn>
        <Btn onClick={() => setOffset(offset + 1)} aria-label="Sljedeći tjedan">→</Btn>
      </div>
      <p className="text-sm text-neutral-400">{fmt(start)} – {fmt(new Date(+end - DAY))}. Vremena su u tvojoj vremenskoj zoni.</p>
      {days.map((d) => {
        const items = (data?.videos ?? []).filter((v) => mondayOf(new Date(v.publish_at)).getTime() === start.getTime() && new Date(v.publish_at).toDateString() === d.toDateString());
        return (
          <Card key={+d} className={items.length ? "" : "opacity-60"}>
            <h2 className="text-sm uppercase text-neutral-400">{fmt(d)}</h2>
            {items.map((v) => <Item key={v.slug} v={v} onChange={reload} />)}
          </Card>
        );
      })}
    </div>
  );
}
