"use client";
import Link from "next/link";
import { Card, Title, fmtDate, useFetch } from "@/components/ui";

type V = { slug: string; title: string; status: "awaiting_a" | "awaiting_b"; publish_at: string | null; pillar: string | null };

export default function Odobrenja() {
  const { data } = useFetch<{ videos: V[] }>("/api/videos", 15000);
  return (
    <div className="space-y-4">
      <Title>Čeka tvoje odobrenje</Title>
      {data && data.videos.length === 0 && <p className="text-neutral-400">Ništa ne čeka.</p>}
      <ul className="space-y-3">
        {data?.videos.map((v) => {
          const a = v.status === "awaiting_a";
          return (
            <li key={v.slug}>
              <Link href={`/${a ? "odobrenje-a" : "odobrenje-b"}/${v.slug}`} className="block">
                <Card>
                  <p className="text-sm text-amber-400">{a ? "Odobrenje A · scenarij" : "Odobrenje B · objava"}</p>
                  <p className="mt-1 font-medium">{v.title}</p>
                  <p className="mt-1 text-sm text-neutral-400">Termin: {fmtDate(v.publish_at)}</p>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
