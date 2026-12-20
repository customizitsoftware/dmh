import { useSyncExternalStore } from "react";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabaseConfig";

/**
 * Small Supabase client for DMH (login, sign-up and database calls).
 * Everything the signed-in person can see or change is limited by the
 * Row Level Security rules in the database, not by this code.
 */

export type AppRole = "super_admin" | "admin" | "mentor" | "student";

export type Profile = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: AppRole;
  status: "active" | "suspended";
};

type Session = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email: string };
};

type RawSession = {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in?: number;
  user: { id: string; email?: string };
};

export type AuthState = {
  status: "loading" | "ready";
  session: Session | null;
  profile: Profile | null;
  profileError: boolean;
  recovery: boolean;
};

const STORAGE_KEY = "dmh.auth.session";

let state: AuthState = { status: "loading", session: null, profile: null, profileError: false, recovery: false };
const listeners = new Set<() => void>();

function setState(patch: Partial<AuthState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function readStored(): Session | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function writeStored(s: Session | null) {
  try {
    if (s) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked (private browsing); the session then lasts until the page closes.
  }
}

function toSession(raw: RawSession): Session {
  const expires = raw.expires_at ?? Math.floor(Date.now() / 1000) + (raw.expires_in ?? 3600);
  return {
    access_token: raw.access_token,
    refresh_token: raw.refresh_token,
    expires_at: expires,
    user: { id: raw.user.id, email: raw.user.email ?? "" },
  };
}

function friendly(body: unknown, status: number): string {
  const b = (body ?? {}) as Record<string, unknown>;
  const msg = String(b.msg ?? b.error_description ?? b.message ?? b.error ?? "");
  const lower = msg.toLowerCase();
  if (lower.includes("invalid login")) return "Incorrect email or password.";
  if (lower.includes("not confirmed")) return "Please confirm your email address first. Check your inbox for the confirmation link.";
  if (lower.includes("already registered") || lower.includes("already been registered"))
    return "An account with this email already exists. Try logging in instead.";
  if (lower.includes("password") && (lower.includes("characters") || lower.includes("weak")))
    return "Choose a stronger password of at least 8 characters.";
  if (status === 429 || lower.includes("rate limit")) return "Too many attempts. Please wait a few minutes and try again.";
  return msg || "Something went wrong. Please try again.";
}

async function authRequest<T>(
  path: string,
  opts: { method?: string; body?: unknown; token?: string; query?: string },
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/auth/v1${path}${opts.query ?? ""}`, {
      method: opts.method ?? "POST",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json",
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch {
    throw new Error("Network problem. Check your connection and try again.");
  }
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) throw new Error(friendly(json, res.status));
  return json as T;
}

let refreshing: Promise<Session | null> | null = null;

async function refreshSession(): Promise<Session | null> {
  const current = state.session;
  if (!current) return null;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const raw = await authRequest<RawSession>("/token", {
          query: "?grant_type=refresh_token",
          body: { refresh_token: current.refresh_token },
        });
        const s = toSession(raw);
        writeStored(s);
        setState({ session: s });
        return s;
      } catch {
        writeStored(null);
        setState({ session: null, profile: null });
        return null;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

async function getToken(): Promise<string | null> {
  const s = state.session;
  if (!s) return null;
  if (s.expires_at - 60 < Date.now() / 1000) {
    const fresh = await refreshSession();
    return fresh?.access_token ?? null;
  }
  return s.access_token;
}

/** Calls the database (PostgREST). Pass `single` to get one row instead of a list. */
export async function rest<T = unknown>(
  path: string,
  opts: { method?: string; body?: unknown; single?: boolean; prefer?: string } = {},
): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    "Content-Type": "application/json",
    Accept: opts.single ? "application/vnd.pgrst.object+json" : "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.prefer) headers.Prefer = opts.prefer;

  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch {
    throw new Error("Network problem. Check your connection and try again.");
  }
  const text = await res.text();
  if (!res.ok) {
    let message = "";
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? "";
    } catch {
      message = "";
    }
    throw new Error(message || "Request failed. Please try again.");
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Calls a database function (e.g. start_exam). */
export function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  return rest<T>(`/rpc/${fn}`, { method: "POST", body: args });
}

async function loadProfile(): Promise<void> {
  const s = state.session;
  if (!s) return;
  try {
    const p = await rest<Profile>(`/profiles?select=id,full_name,email,phone,role,status&id=eq.${s.user.id}`, {
      single: true,
    });
    setState({ profile: p, profileError: false });
  } catch {
    setState({ profile: null, profileError: true });
  }
}

async function init() {
  if (typeof window === "undefined") return;
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const at = hash.get("access_token");
  const rt = hash.get("refresh_token");
  if (at && rt) {
    // Arrived from an email link (confirm account / reset password).
    try {
      const user = await authRequest<{ id: string; email?: string }>("/user", { method: "GET", token: at });
      const exp = Number(hash.get("expires_at")) || Math.floor(Date.now() / 1000) + Number(hash.get("expires_in") ?? 3600);
      const s: Session = {
        access_token: at,
        refresh_token: rt,
        expires_at: exp,
        user: { id: user.id, email: user.email ?? "" },
      };
      writeStored(s);
      setState({ session: s, recovery: hash.get("type") === "recovery" });
    } catch {
      // The link was invalid or expired; the person can simply log in or request a new link.
    }
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  } else {
    const stored = readStored();
    if (stored) setState({ session: stored });
  }
  if (state.session) {
    await getToken();
    if (state.session) await loadProfile();
  }
  setState({ status: "ready" });
}

if (typeof window !== "undefined") {
  void init();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const getSnapshot = () => state;

export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function homeForRole(role: AppRole): string {
  return role === "super_admin" || role === "admin" ? "/admin" : "/portal";
}

export async function signIn(email: string, password: string): Promise<Profile | null> {
  const raw = await authRequest<RawSession>("/token", {
    query: "?grant_type=password",
    body: { email: email.trim().toLowerCase(), password },
  });
  const s = toSession(raw);
  writeStored(s);
  setState({ session: s, profile: null, recovery: false });
  await loadProfile();
  return state.profile;
}

export async function signUp(input: {
  fullName: string;
  phone: string;
  email: string;
  password: string;
}): Promise<{ needsConfirmation: boolean }> {
  const redirect = encodeURIComponent(`${window.location.origin}/portal`);
  const raw = await authRequest<Partial<RawSession>>("/signup", {
    query: `?redirect_to=${redirect}`,
    body: {
      email: input.email.trim().toLowerCase(),
      password: input.password,
      data: { full_name: input.fullName.trim(), phone: input.phone.trim() },
    },
  });
  if (raw.access_token && raw.refresh_token && raw.user) {
    const s = toSession(raw as RawSession);
    writeStored(s);
    setState({ session: s, profile: null });
    await loadProfile();
    return { needsConfirmation: false };
  }
  return { needsConfirmation: true };
}

export async function signOut(): Promise<void> {
  const token = state.session?.access_token;
  if (token) {
    try {
      await authRequest("/logout", { token });
    } catch {
      // Signing out locally is enough if the server can't be reached.
    }
  }
  writeStored(null);
  setState({ session: null, profile: null, recovery: false, profileError: false });
}

export async function requestPasswordReset(email: string): Promise<void> {
  const redirect = encodeURIComponent(`${window.location.origin}/reset-password`);
  await authRequest("/recover", { query: `?redirect_to=${redirect}`, body: { email: email.trim().toLowerCase() } });
}

export async function updatePassword(newPassword: string): Promise<void> {
  const token = await getToken();
  if (!token) throw new Error("Your reset link has expired. Please request a new one.");
  await authRequest("/user", { method: "PUT", token, body: { password: newPassword } });
  setState({ recovery: false });
}

export async function updateOwnProfile(fullName: string, phone: string): Promise<void> {
  const s = state.session;
  if (!s) throw new Error("Please log in again.");
  await rest(`/profiles?id=eq.${s.user.id}`, {
    method: "PATCH",
    body: { full_name: fullName.trim(), phone: phone.trim() || null },
    prefer: "return=minimal",
  });
  await loadProfile();
}

export const reloadProfile = loadProfile;

/** Uploads a file to the private "submissions" bucket. The path must start with the student's own id. */
export async function uploadSubmissionFile(file: File): Promise<string> {
  const s = state.session;
  const token = await getToken();
  if (!s || !token) throw new Error("Please log in again.");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${s.user.id}/${Date.now()}-${safeName}`;
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/storage/v1/object/submissions/${path}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": file.type || "application/octet-stream",
      },
      body: file,
    });
  } catch {
    throw new Error("Network problem. Check your connection and try again.");
  }
  if (!res.ok) throw new Error("The file could not be uploaded. Files must be 10 MB or smaller.");
  return path;
}

/** Gives a temporary link to open a private submission file. */
export async function submissionFileUrl(path: string): Promise<string> {
  const token = await getToken();
  if (!token) throw new Error("Please log in again.");
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/submissions/${path}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expiresIn: 600 }),
    });
  } catch {
    throw new Error("Network problem. Check your connection and try again.");
  }
  if (!res.ok) throw new Error("Couldn't open that file.");
  const json = (await res.json()) as { signedURL?: string };
  if (!json.signedURL) throw new Error("Couldn't open that file.");
  const rel = json.signedURL.startsWith("/storage/v1") ? json.signedURL : `/storage/v1${json.signedURL}`;
  return `${SUPABASE_URL}${rel}`;
}
