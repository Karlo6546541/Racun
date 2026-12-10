"use client";
import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api, captureKeyFromUrl, getKey } from "@/lib/api-client";

type Worker = { online: boolean; last_seen: string | null };
const Ctx = createContext<Worker | null>(null);
export const useWorker = () => useContext(Ctx);

const NAV = [
  { href: "/", label: "Ideje" },
  { href: "/odobrenja", label: "Odobri" },
  { href: "/status", label: "Status" },
  { href: "/kalendar", label: "Kalendar" },
  { href: "/komentari", label: "Komentari" },
  { href: "/analitika", label: "Analitika" },
];

/**
 * Bez ispravnog ključa se NE prikazuje ništa (prazna stranica). Ključ se
 * provjerava isključivo na poslužitelju preko /api/ping; ovdje se samo
 * čuva i šalje u zaglavlju.
 */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [worker, setWorker] = useState<Worker | null>(null);
  const path = usePathname();

  useEffect(() => {
    captureKeyFromUrl();
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    let alive = true;
    const onUnauth = () => alive && setState("denied");
    window.addEventListener("ytr-unauth", onUnauth);
    const ping = async () => {
      if (!getKey()) { setState("denied"); return; }
      try {
        const r = await api<{ worker: Worker }>("/api/ping");
        if (alive) { setWorker(r.worker); setState("ok"); }
      } catch { /* 401 obrađen u api(); mrežna greška: zadrži stanje */ }
    };
    ping();
    const t = setInterval(ping, 20000);
    return () => { alive = false; clearInterval(t); window.removeEventListener("ytr-unauth", onUnauth); };
  }, []);

  if (state !== "ok") return null;
  return (
    <Ctx.Provider value={worker}>
      {worker && !worker.online && (
        <div className="bg-amber-700 px-4 py-3 text-center text-sm font-medium text-white" role="status">
          Laptop offline — poslovi čekaju u redu
        </div>
      )}
      <main className="mx-auto min-h-screen max-w-xl px-4 pb-28 pt-2">
        <div className="flex justify-end">
          <Link href="/postavke" className={`flex items-center px-2 text-sm ${path.startsWith("/postavke") ? "font-semibold text-emerald-400" : "text-neutral-400"}`}>Postavke</Link>
        </div>
        {children}
      </main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-neutral-800 bg-neutral-950 pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex max-w-xl">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <li key={n.href} className="flex-1">
                <Link href={n.href} className={`flex min-h-[56px] items-center justify-center text-xs ${active ? "font-semibold text-emerald-400" : "text-neutral-400"}`}>
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </Ctx.Provider>
  );
}
