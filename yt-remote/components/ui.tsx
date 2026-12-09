"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-neutral-800 bg-neutral-900 p-4 ${className}`}>{children}</section>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "danger" | "ghost" };
export function Btn({ tone = "ghost", className = "", ...p }: BtnProps) {
  const t = tone === "primary" ? "bg-emerald-600 text-white" : tone === "danger" ? "bg-red-700 text-white" : "border border-neutral-700 text-neutral-100";
  return <button {...p} className={`min-h-[48px] min-w-[48px] rounded-lg px-4 text-base font-medium disabled:opacity-40 ${t} ${className}`} />;
}

export function Title({ children }: { children: React.ReactNode }) {
  return <h1 className="mb-4 text-xl font-semibold">{children}</h1>;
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

/** Potvrda prije nepovratne radnje (npr. "Objavi sada?"). */
export function ConfirmSheet({ open, title, text, confirmLabel, onConfirm, onCancel }: {
  open: boolean; title: string; text?: string; confirmLabel: string; onConfirm: () => void | Promise<void>; onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/70" role="dialog" aria-modal="true">
      <div ref={ref} tabIndex={-1} className="w-full space-y-3 rounded-t-xl border-t border-neutral-700 bg-neutral-900 p-4 pb-8">
        <h2 className="text-lg font-semibold">{title}</h2>
        {text && <p className="text-neutral-300">{text}</p>}
        <Btn tone="danger" className="w-full" disabled={busy}
          onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>{confirmLabel}</Btn>
        <Btn className="w-full" disabled={busy} onClick={onCancel}>Odustani</Btn>
      </div>
    </div>
  );
}

export const fmtDate = (s: string | null) =>
  s ? new Date(s).toLocaleString("hr-HR", { dateStyle: "medium", timeStyle: "short" }) : "—";
