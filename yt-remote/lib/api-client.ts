const KEY = "ytr_key";
export const getKey = () => (typeof window === "undefined" ? null : localStorage.getItem(KEY));
export const setKey = (k: string) => localStorage.setItem(KEY, k);
export const clearKey = () => localStorage.removeItem(KEY);

/** Prvo otvaranje: ?key=... -> localStorage i briše se iz adrese. */
export function captureKeyFromUrl(): void {
  const url = new URL(window.location.href);
  const k = url.searchParams.get("key");
  if (k === null) return;
  if (k) setKey(k);
  url.searchParams.delete("key");
  window.history.replaceState(null, "", url.pathname + (url.search || "") + url.hash);
}

export class ApiError extends Error { constructor(public status: number) { super(String(status)); } }

export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const k = getKey();
  if (k) headers.set("x-app-key", k);
  if (init.body) headers.set("content-type", "application/json");
  const res = await fetch(path, { ...init, headers, cache: "no-store" });
  if (res.status === 401) { clearKey(); window.dispatchEvent(new Event("ytr-unauth")); }
  if (!res.ok) throw new ApiError(res.status);
  return (await res.json()) as T;
}
export const post = <T = unknown>(path: string, data: unknown) => api<T>(path, { method: "POST", body: JSON.stringify(data) });
export const patch = <T = unknown>(path: string, data: unknown) => api<T>(path, { method: "PATCH", body: JSON.stringify(data) });
