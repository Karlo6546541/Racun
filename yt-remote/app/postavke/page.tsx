"use client";
import { useEffect, useState } from "react";
import { api, post } from "@/lib/api-client";
import { Btn, Card, Title, useFetch } from "@/components/ui";

type S = { channel_name: string; tone: string; daily_auto_reply_limit: number; schedule: string[]; timezone: string };
const b64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const input = "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3";

export default function Postavke() {
  const { data } = useFetch<{ settings: S }>("/api/settings");
  const [f, setF] = useState<{ channel_name: string; tone: string; limit: string; schedule: string; timezone: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [pushMsg, setPushMsg] = useState("");

  useEffect(() => {
    const s = data?.settings; if (!s || f) return;
    setF({ channel_name: s.channel_name, tone: s.tone, limit: String(s.daily_auto_reply_limit), schedule: s.schedule.join(", "), timezone: s.timezone });
  }, [data, f]);

  const save = async () => {
    if (!f) return;
    try {
      await api("/api/settings", { method: "PUT", body: JSON.stringify({
        channel_name: f.channel_name, tone: f.tone, daily_auto_reply_limit: Number(f.limit),
        schedule: f.schedule.split(",").map((x) => x.trim()).filter(Boolean), timezone: f.timezone }) });
      setMsg("Spremljeno.");
    } catch { setMsg("Neispravan unos (termini: „Mon 16:00, Wed 16:00”)."); }
  };

  const enablePush = async () => {
    try {
      const cfg = await api<{ configured: boolean; publicKey: string | null }>("/api/push");
      if (!cfg.configured || !cfg.publicKey) return setPushMsg("VAPID ključevi nisu postavljeni na poslužitelju.");
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setPushMsg("Ovaj preglednik ne podržava push (na iPhoneu prvo dodaj aplikaciju na početni zaslon).");
      if ((await Notification.requestPermission()) !== "granted") return setPushMsg("Dozvola nije dana.");
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(cfg.publicKey) });
      await post("/api/push", sub.toJSON());
      setPushMsg("Obavijesti uključene na ovom uređaju.");
    } catch { setPushMsg("Nije uspjelo uključiti obavijesti."); }
  };
  const testPush = async () => { const r = await post<{ sent: number }>("/api/push/test", {}); setPushMsg(r.sent ? "Poslano." : "Nema pretplaćenih uređaja."); };

  if (!f) return null;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="space-y-4">
      <Title>Postavke</Title>
      <Card className="space-y-3">
        <label className="block text-sm text-neutral-400">Ime kanala<input className={input} value={f.channel_name} onChange={set("channel_name")} /></label>
        <label className="block text-sm text-neutral-400">Ton (engleski)<textarea className={input + " py-2"} rows={2} value={f.tone} onChange={set("tone")} /></label>
        <label className="block text-sm text-neutral-400">Dnevni limit objavljenih odgovora<input className={input} inputMode="numeric" value={f.limit} onChange={set("limit")} /></label>
        <label className="block text-sm text-neutral-400">Termini (npr. Mon 16:00, Wed 16:00, Fri 16:00)<input className={input} value={f.schedule} onChange={set("schedule")} /></label>
        <label className="block text-sm text-neutral-400">Vremenska zona termina<input className={input} value={f.timezone} onChange={set("timezone")} /></label>
        <Btn tone="primary" className="w-full" onClick={save}>Spremi</Btn>
        {msg && <p className="text-sm" role="status">{msg}</p>}
      </Card>
      <Card className="space-y-3">
        <p className="font-medium">Push obavijesti</p>
        <Btn className="w-full" onClick={enablePush}>Uključi na ovom uređaju</Btn>
        <Btn className="w-full" onClick={testPush}>Pošalji probnu obavijest</Btn>
        {pushMsg && <p className="text-sm" role="status">{pushMsg}</p>}
      </Card>
    </div>
  );
}
