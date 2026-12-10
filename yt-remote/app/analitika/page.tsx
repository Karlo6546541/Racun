"use client";
import { useState } from "react";
import { post } from "@/lib/api-client";
import { Btn, Card, Title, fmtDate, useFetch } from "@/components/ui";
import LineChart, { SERIES } from "@/components/LineChart";
import type { VideoSummary } from "@/lib/analytics";

interface Resp { dates: string[]; videos: VideoSummary[]; suggestion: { text: string; generated_at: string } | null }
const MAX_SERIES = SERIES.length;

export default function Analitika() {
  const { data, reload } = useFetch<Resp>("/api/analytics", 30000);
  const [msg, setMsg] = useState("");
  const refresh = async () => {
    const r = await post<{ existing?: boolean }>("/api/jobs", { type: "analyze_channel" });
    setMsg(r.existing ? "Analiza već čeka ili radi." : "Analiza zadana. Laptop je preuzima unutar 30 s; osvježi nakon par minuta.");
    reload();
  };
  if (!data) return null;
  const top = data.videos.slice(0, MAX_SERIES)
    .sort((a, b) => a.created_at.localeCompare(b.created_at)); // boja prati video (po datumu nastanka), ne rang
  const showCtr = data.videos.some((v) => v.ctr !== null);

  return (
    <div className="space-y-4">
      <Title>Analitika</Title>
      <Btn className="w-full" onClick={refresh}>Osvježi analitiku</Btn>
      {msg && <p className="text-sm text-neutral-300" role="status">{msg}</p>}

      <Card>
        <h2 className="mb-1 text-sm uppercase text-neutral-400">Prijedlog za idući tjedan</h2>
        {data.suggestion ? (
          <>
            <p>{data.suggestion.text}</p>
            <p className="mt-2 text-xs text-neutral-500">Generirano {fmtDate(data.suggestion.generated_at)}</p>
          </>
        ) : <p className="text-neutral-400">Još nema prijedloga. Osvježi analitiku nakon što je barem jedan video objavljen.</p>}
      </Card>

      {data.videos.length === 0 ? (
        <p className="text-neutral-400">Još nema podataka o pregledima.</p>
      ) : (
        <>
          <Card>
            <h2 className="mb-2 font-medium">Dnevni pregledi, zadnjih 28 dana</h2>
            <LineChart dates={data.dates} series={top.map((v) => ({ name: v.title, values: v.daily }))} />
            {data.videos.length > MAX_SERIES && <p className="mt-2 text-xs text-neutral-500">Grafikon prikazuje {MAX_SERIES} najgledanija videa; ostali su u tablici.</p>}
          </Card>
          <Card>
            <h2 className="mb-2 font-medium">Po videu, zadnjih 28 dana</h2>
            <div>
              <table className="w-full text-left text-sm">
                <thead className="text-neutral-400">
                  <tr><th className="pb-2 pr-2 font-normal">Video</th><th className="pb-2 pr-2 text-right font-normal">Pregl.</th>
                    <th className="pb-2 pr-2 text-right font-normal">Ø gled.</th>{showCtr && <th className="pb-2 pr-2 text-right font-normal">CTR</th>}
                    <th className="pb-2 pr-2 text-right font-normal">Pretpl.</th><th className="pb-2 text-right font-normal">Sati</th></tr>
                </thead>
                <tbody>
                  {data.videos.map((v) => (
                    <tr key={v.slug} className="border-t border-neutral-800 align-top">
                      <td className="py-2 pr-2">{v.title}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{v.views}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{v.avg_view_pct === null ? "—" : `${v.avg_view_pct}%`}</td>
                      {showCtr && <td className="py-2 pr-2 text-right tabular-nums">{v.ctr === null ? "—" : `${v.ctr}%`}</td>}
                      <td className="py-2 pr-2 text-right tabular-nums">{v.subs}</td>
                      <td className="py-2 text-right tabular-nums">{v.watch_hours}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-neutral-500">Ø gled. = prosječni postotak pogledanog videa. CTR se u ovoj verziji ne dohvaća.</p>
          </Card>
        </>
      )}
    </div>
  );
}
