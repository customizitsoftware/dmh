import React, { useState } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Textarea } from "../../components/Textarea";
import { Spinner } from "../../components/Spinner";
import { Field } from "../../components/Field";
import { rest, rpc } from "../../helpers/supabaseAuth";
import { useProgrammes } from "../../helpers/useProgrammes";
import { fmtDate } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";

export default function ProgrammesPanel() {
  const { programmes, error: loadError, reload } = useProgrammes();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const reset = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError("Please give the programme a title.");
      return;
    }
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const body = { title: title.trim(), description: description.trim() || null };
      if (editingId) {
        await rest(`/programmes?id=eq.${editingId}`, { method: "PATCH", body, prefer: "return=minimal" });
      } else {
        await rest(`/programmes`, { method: "POST", body, prefer: "return=minimal" });
      }
      setMsg(editingId ? "Programme updated." : "Programme created. Activate it when you are ready for students to see it.");
      reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the programme.");
    } finally {
      setBusy(false);
    }
  };

  const activate = async (id: string) => {
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      await rpc("activate_programme", { p_programme: id });
      setMsg("Programme activated. Any other programme was switched off.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't activate the programme.");
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async (id: string) => {
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      await rest(`/programmes?id=eq.${id}`, { method: "PATCH", body: { is_published: false }, prefer: "return=minimal" });
      setMsg("Programme deactivated. Students no longer see it.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't deactivate the programme.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.list}>
      <form className={styles.card} onSubmit={save} noValidate>
        <h2 className={styles.cardTitle}>{editingId ? "Edit programme" : "Create a programme"}</h2>
        <p className={styles.muted}>Only one programme can be active at a time. Students only see the active programme.</p>
        <Field label="Title">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="30-Day Mentorship Journey" />
        </Field>
        <Field label="Description">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </Field>
        {error && <p className={styles.error}>{error}</p>}
        {msg && <p className={styles.success}>{msg}</p>}
        <div className={styles.row}>
          <Button type="submit" disabled={busy}>
            {editingId ? "Save changes" : "Create programme"}
          </Button>
          {editingId && (
            <Button variant="outline" onClick={reset}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <h2 className={styles.cardTitle}>All programmes</h2>
      {loadError && <p className={styles.error}>{loadError}</p>}
      {!programmes && !loadError && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {programmes && programmes.length === 0 && <div className={styles.centerMsg}>No programmes yet. Create the first one above.</div>}
      {programmes?.map((p) => (
        <div key={p.id} className={styles.card}>
          <div className={styles.spread}>
            <div>
              <h3 className={styles.cardTitle}>{p.title}</h3>
              <span className={styles.appMeta}>Created {fmtDate(p.created_at)}</span>
            </div>
            <span className={`${styles.badge} ${p.is_published ? styles.badgeApproved : styles.badgePending}`}>
              {p.is_published ? "Active" : "Inactive"}
            </span>
          </div>
          {p.description && <p className={styles.muted}>{p.description}</p>}
          <div className={styles.row}>
            {p.is_published ? (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void deactivate(p.id)}>
                Deactivate
              </Button>
            ) : (
              <Button size="sm" disabled={busy} onClick={() => void activate(p.id)}>
                Activate
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditingId(p.id);
                setTitle(p.title);
                setDescription(p.description ?? "");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Edit
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
