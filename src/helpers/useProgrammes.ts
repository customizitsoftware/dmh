import { useCallback, useEffect, useState } from "react";
import { rest } from "./supabaseAuth";
import type { Programme } from "./academic";

/** Loads all programmes and keeps track of the one being worked on (the active one by default). */
export function useProgrammes() {
  const [programmes, setProgrammes] = useState<Programme[] | null>(null);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const rows = await rest<Programme[]>(`/programmes?select=*&order=created_at.desc`);
      setProgrammes(rows);
      setSelected((cur) => {
        if (cur && rows.some((r) => r.id === cur)) return cur;
        const active = rows.find((r) => r.is_published);
        return (active ?? rows[0])?.id ?? "";
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load programmes.");
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { programmes, selected, setSelected, error, reload };
}
