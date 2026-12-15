import { mockHandle } from "../mock/server";

/**
 * Single HTTP entry point. With VITE_API_BASE_URL set, calls the real backend
 * (e.g. https://api.example.com) at `${base}/api/v1${path}` with a Bearer token.
 * Without it, the same method + path is served by the in-browser mock server.
 */
const BASE = (import.meta.env["VITE_API_BASE_URL"] as string | undefined)?.replace(/\/$/, "") ?? "";
export const API_MODE = BASE ? "live" : "mock";
export const TOKEN_KEY = "medistock.token";
let onUnauthorizedHandler: (() => void) | null = null;
export function registerUnauthorizedHandler(fn: () => void) { onUnauthorizedHandler = fn; }

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

export function getToken() { return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY); }
export function setToken(t: string | null) { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); }

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type Query = Record<string, string | number | boolean | undefined | null>;

function qs(query?: Query) {
  if (!query) return "";
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export async function request<T>(method: Method, path: string, opts: { query?: Query | undefined; body?: unknown; form?: FormData | undefined } = {}): Promise<T> {
  const url = `/api/v1${path}${qs(opts.query)}`;
  const token = getToken();
  if (!BASE) {
    const res = await mockHandle(method, url, opts.form ?? opts.body, token);
    if (res.status >= 400) throw new ApiError(res.status, (res.body as { message?: string })?.message ?? "Request failed");
    return res.body as T;
  }
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (opts.body !== undefined && !opts.form) headers["Content-Type"] = "application/json";
  const res = await fetch(BASE + url, { method, headers, body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : null) });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401) {
    setToken(null);
    onUnauthorizedHandler?.();
  }
  if (!res.ok) throw new ApiError(res.status, (data as { message?: string } | null)?.message ?? res.statusText);
  return data as T;
}
