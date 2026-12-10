"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-ios-card p-4 ${className}`}>{children}</section>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "danger" | "ghost" };
/** primary = ispunjeno plavo, ghost = tonirano (plavi tekst na sivom), danger = crveno. */
export function Btn({ tone = "ghost", className = "", ...p }: BtnProps) {
  const t = tone === "primary" ? "bg-ios-blue text-white" : tone === "danger" ? "bg-ios-red text-white" : "bg-ios-fill text-ios-blue";
  return <button {...p} className={`min-h-[50px] min-w-[50px] rounded-xl px-4 text-[17px] font-semibold disabled:opacity-40 ${t} ${className}`} />;
}

export function Title({ children }: { children: React.ReactNode }) {
  return <h1 className="mb-4 mt-1 text-[34px] font-bold leading-[1.1] tracking-tight">{children}</h1>;
}

/** Dohvat s osvježavanjem (polling) i ručnim reloadom. */
export function useFetch<T>(path: string, everyMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState(false);
  const load = useCallback(async () => {
    try { setData(await api<T>(path)); setErr(false); } catch { setErr(true); }
  }, [path]);
  useEffect(() => {
    load();
    if (!everyMs) return;
    const t = setInterval(load, everyMs);
    return () => clearInterval(t);
  }, [load, everyMs]);
  return { data, err, reload: load };
}

/** Potvrda u stilu iOS action sheeta (npr. "Objavi sada?"). */
export function ConfirmSheet({ open, title, text, confirmLabel, onConfirm, onCancel }: {
  open: boolean; title: string; text?: string; confirmLabel: string; onConfirm: () => void | Promise<void>; onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm" role="dialog" aria-modal="true" onClick={onCancel}>
      <div ref={ref} tabIndex={-1} onClick={(e) => e.stopPropagation()}
        className="w-full space-y-2 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] outline-none">
        <div className="overflow-hidden rounded-2xl bg-ios-card/95 backdrop-blur-xl">
          <div className="px-4 pb-3 pt-4 text-center">
            <h2 className="text-[17px] font-semibold">{title}</h2>
            {text && <p className="mt-1 text-[13px] leading-snug text-ios-label2">{text}</p>}
          </div>
          <button disabled={busy} className="min-h-[56px] w-full border-t border-ios-sep text-[20px] font-semibold text-ios-blue disabled:opacity-40"
            onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>{confirmLabel}</button>
        </div>
        <button disabled={busy} onClick={onCancel} className="min-h-[56px] w-full rounded-2xl bg-ios-card text-[20px] font-semibold text-ios-blue">Odustani</button>
      </div>
    </div>
  );
}

export const fmtDate = (s: string | null) =>
  s ? new Date(s).toLocaleString("hr-HR", { dateStyle: "medium", timeStyle: "short" }) : "—";
