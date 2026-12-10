"use client";
import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api, captureKeyFromUrl, getKey } from "@/lib/api-client";

type Worker = { online: boolean; last_seen: string | null };
const Ctx = createContext<Worker | null>(null);
export const useWorker = () => useContext(Ctx);

const icon = (d: React.ReactNode) => (
  <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
);
const NAV = [
  { href: "/", label: "Ideje", icon: icon(<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />) },
  { href: "/odobrenja", label: "Odobri", icon: icon(<><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 9.8" /></>) },
  { href: "/status", label: "Status", icon: icon(<path d="M4 7h16M4 12h16M4 17h10" />) },
  { href: "/kalendar", label: "Kalendar", icon: icon(<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>) },
  { href: "/komentari", label: "Komentari", icon: icon(<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />) },
  { href: "/analitika", label: "Analitika", icon: icon(<path d="M5 20V10M12 20V4M19 20v-7" />) },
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
        <div className="bg-ios-orange px-4 py-2.5 text-center text-[15px] font-semibold text-black" role="status">
          Laptop offline — poslovi čekaju u redu
        </div>
      )}
      <main className="mx-auto min-h-screen max-w-xl px-4 pb-32 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex justify-end">
          <Link href="/postavke" className={`flex items-center px-2 text-[17px] text-ios-blue ${path.startsWith("/postavke") ? "font-semibold" : ""}`}>Postavke</Link>
        </div>
        {children}
      </main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-ios-sep/60 bg-black/70 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <ul className="mx-auto flex max-w-xl">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <li key={n.href} className="flex-1">
                <Link href={n.href} className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[10px] ${active ? "text-ios-blue" : "text-ios-label2"}`}>
                  {n.icon}{n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </Ctx.Provider>
  );
}
