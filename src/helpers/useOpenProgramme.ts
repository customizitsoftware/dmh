import { useEffect, useState } from "react";
import { rpc } from "./supabaseAuth";

export type OpenProgramme = { id: string; title: string; description: string | null };

/** The one programme that is currently open for applications (the active programme), or null. */
export async function fetchOpenProgramme(): Promise<OpenProgramme | null> {
  try {
    const rows = await rpc<OpenProgramme[]>("open_programme");
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export function useOpenProgramme(): { loading: boolean; programme: OpenProgramme | null } {
  const [state, setState] = useState<{ loading: boolean; programme: OpenProgramme | null }>({ loading: true, programme: null });
  useEffect(() => {
    let cancelled = false;
    void fetchOpenProgramme().then((p) => {
      if (!cancelled) setState({ loading: false, programme: p });
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

export function isStaffRole(role: string | undefined | null): boolean {
  return role === "admin" || role === "super_admin";
}
