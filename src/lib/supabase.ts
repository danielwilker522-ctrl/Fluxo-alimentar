import type { AuthUser } from "../types";

export const SB_URL = "https://qwqeqlrcfmktoktljolg.supabase.co";
export const SB_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF3cWVxbHJjZm1rdG9rdGxqb2xnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEzMzEwMjYsImV4cCI6MjA5NjkwNzAyNn0.v5Jgg_-C_cuTjNU2HkX4Ixcxqy5-SZUzwpidmJzCFsA";

// Token da sessão autenticada — tem de ser enviado em vez da anon key
// para que auth.uid() funcione nas políticas de RLS.
let SB_TOKEN: string | null = null;
export function setSbToken(t: string | null) {
  SB_TOKEN = t;
}

export async function sbFetch<T = unknown>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_TOKEN || SB_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...opts.headers,
    },
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}) as { message?: string });
    throw new Error(e.message || res.statusText);
  }
  const t = await res.text();
  return (t ? JSON.parse(t) : null) as T;
}

export async function sbAuth(action: string, body: Record<string, unknown>) {
  const res = await fetch(`${SB_URL}/auth/v1/${action}`, {
    method: "POST",
    headers: { apikey: SB_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const d = await res.json();
  if (d.error || d.error_description) throw new Error(d.error_description || d.error);
  return d as { access_token: string; user: AuthUser };
}

export async function sbMe(token: string): Promise<AuthUser> {
  const res = await fetch(`${SB_URL}/auth/v1/user`, {
    headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` },
  });
  return res.json();
}

// ── QR Code das mesas ────────────────────────────────────────────────────────
export const CLIENT_APP_URL = "https://foodflowcliente.vercel.app";

export function mesaLink(restaurantId: number, tableNumber: number): string {
  return `${CLIENT_APP_URL}/?r=${restaurantId}&mesa=${tableNumber}`;
}

export function qrImageUrl(link: string, size = 300): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(link)}`;
}
