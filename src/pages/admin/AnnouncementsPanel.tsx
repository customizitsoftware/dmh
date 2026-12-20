import React, { useCallback, useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Textarea } from "../../components/Textarea";
import { Spinner } from "../../components/Spinner";
import { Field } from "../../components/Field";
import { rest, useAuth } from "../../helpers/supabaseAuth";
import { fmtDate } from "../../helpers/academic";
import { getActiveProgramme } from "../../helpers/academic";
import type { Programme } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";

type Row = { id: string; title: string; body: string; is_published: boolean; programme_id: string | null; created_at: string };

export default function AnnouncementsPanel() {
  const { profile } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [programme, setProgramme] = useState<Programme | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [scope, setScope] = useState<"all" | "programme">("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, active] = await Promise.all([
        rest<Row[]>(`/announcements?select=*&order=created_at.desc`),
        getActiveProgramme(),
      ]);
      setRows(list);
      setProgramme(active);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load announcements.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const post = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || body.trim().length < 2) {
      setError("Please enter a title and a message.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await rest(`/announcements`, {
        method: "POST",
        body: {
          title: title.trim(),
          body: body.trim(),
          programme_id: scope === "programme" && programme ? programme.id : null,
          is_published: true,
          created_by: profile?.id ?? null,
        },
        prefer: "return=minimal",
      });
      setTitle("");
      setBody("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't post the announcement.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (r: Row) => {
    try {
      await rest(`/announcements?id=eq.${r.id}`, { method: "PATCH", body: { is_published: !r.is_published }, prefer: "return=minimal" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update.");
    }
  };

  const remove = async (r: Row) => {
    if (!window.confirm("Delete this announcement?")) return;
    try {
      await rest(`/announcements?id=eq.${r.id}`, { method: "DELETE", prefer: "return=minimal" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete.");
    }
  };

  return (
    <div className={styles.list}>
      <form className={styles.card} onSubmit={post} noValidate>
        <h2 className={styles.cardTitle}>Post an announcement</h2>
        <Field label="Title">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Message">
          <Textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <Field label="Who sees it">
          <select className="ui-select" value={scope} onChange={(e) => setScope(e.target.value as "all" | "programme")}>
            <option value="all">Everyone</option>
            <option value="programme" disabled={!programme}>
              {programme ? `Only ${programme.title}` : "Active programme (none active)"}
            </option>
          </select>
        </Field>
        {error && <p className={styles.error}>{error}</p>}
        <div>
          <Button type="submit" disabled={busy}>
            Post
          </Button>
        </div>
      </form>

      {!rows && !error && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {rows?.map((r) => (
        <div key={r.id} className={styles.card}>
          <div className={styles.spread}>
            <h3 className={styles.cardTitle}>{r.title}</h3>
            <span className={`${styles.badge} ${r.is_published ? styles.badgeApproved : styles.badgePending}`}>
              {r.is_published ? "Visible" : "Hidden"}
            </span>
          </div>
          <p className={styles.muted}>{r.body}</p>
          <span className={styles.appMeta}>{fmtDate(r.created_at)}</span>
          <div className={styles.row}>
            <Button size="sm" variant="outline" onClick={() => void toggle(r)}>
              {r.is_published ? "Hide" : "Show"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void remove(r)}>
              Delete
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
