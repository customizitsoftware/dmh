import React, { useCallback, useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Textarea } from "../../components/Textarea";
import { Spinner } from "../../components/Spinner";
import { CheckField, Field, ProgrammePicker } from "../../components/Field";
import { rest } from "../../helpers/supabaseAuth";
import { useProgrammes } from "../../helpers/useProgrammes";
import type { Lesson } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";

type Form = {
  day_number: string;
  title: string;
  intro: string;
  content: string;
  scriptures: string;
  key_takeaways: string;
  reflection_questions: string;
  practical_assignment: string;
  video_url: string;
  is_published: boolean;
};

const empty: Form = {
  day_number: "",
  title: "",
  intro: "",
  content: "",
  scriptures: "",
  key_takeaways: "",
  reflection_questions: "",
  practical_assignment: "",
  video_url: "",
  is_published: false,
};

export default function LessonsPanel() {
  const { programmes, selected, setSelected, error: loadError } = useProgrammes();
  const [lessons, setLessons] = useState<Lesson[] | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!selected) return;
    try {
      setLessons(await rest<Lesson[]>(`/lessons?select=*&programme_id=eq.${selected}&order=day_number.asc`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load lessons.");
    }
  }, [selected]);

  useEffect(() => {
    setLessons(null);
    void load();
  }, [load]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const day = Number(form.day_number);
    if (!Number.isInteger(day) || day < 1) {
      setError("Enter the day number (1, 2, 3 …).");
      return;
    }
    if (form.title.trim().length < 2) {
      setError("Please enter a lesson title.");
      return;
    }
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const nz = (v: string) => (v.trim() ? v.trim() : null);
      const body = {
        programme_id: selected,
        day_number: day,
        title: form.title.trim(),
        intro: nz(form.intro),
        content: nz(form.content),
        scriptures: nz(form.scriptures),
        key_takeaways: nz(form.key_takeaways),
        reflection_questions: nz(form.reflection_questions),
        practical_assignment: nz(form.practical_assignment),
        video_url: nz(form.video_url),
        is_published: form.is_published,
      };
      if (editingId) await rest(`/lessons?id=eq.${editingId}`, { method: "PATCH", body, prefer: "return=minimal" });
      else await rest(`/lessons`, { method: "POST", body, prefer: "return=minimal" });
      setMsg(editingId ? "Lesson updated." : "Lesson added.");
      setForm(empty);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the lesson.");
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (l: Lesson) => {
    try {
      await rest(`/lessons?id=eq.${l.id}`, { method: "PATCH", body: { is_published: !l.is_published }, prefer: "return=minimal" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update the lesson.");
    }
  };

  const remove = async (l: Lesson) => {
    if (!window.confirm(`Delete Day ${l.day_number}: ${l.title}?`)) return;
    try {
      await rest(`/lessons?id=eq.${l.id}`, { method: "DELETE", prefer: "return=minimal" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete the lesson (students may have completed it).");
    }
  };

  if (!programmes) {
    return (
      <div className={styles.centerMsg}>
        {loadError ? <p className={styles.error}>{loadError}</p> : <Spinner size="lg" />}
      </div>
    );
  }
  if (programmes.length === 0) return <div className={styles.centerMsg}>Create a programme first, then add its daily lessons.</div>;

  return (
    <div className={styles.list}>
      <ProgrammePicker programmes={programmes} value={selected} onChange={setSelected} />

      <form className={styles.card} onSubmit={save} noValidate>
        <h2 className={styles.cardTitle}>{editingId ? "Edit lesson" : "Add a daily lesson"}</h2>
        <div className={styles.formGrid}>
          <Field label="Day number">
            <Input type="number" min={1} value={form.day_number} onChange={(e) => set("day_number", e.target.value)} />
          </Field>
          <Field label="Lesson title">
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
        </div>
        <Field label="Introduction">
          <Textarea rows={2} value={form.intro} onChange={(e) => set("intro", e.target.value)} />
        </Field>
        <Field label="Main teaching">
          <Textarea rows={6} value={form.content} onChange={(e) => set("content", e.target.value)} />
        </Field>
        <Field label="Scriptures">
          <Textarea rows={2} value={form.scriptures} onChange={(e) => set("scriptures", e.target.value)} />
        </Field>
        <Field label="Key takeaways">
          <Textarea rows={3} value={form.key_takeaways} onChange={(e) => set("key_takeaways", e.target.value)} />
        </Field>
        <Field label="Reflection questions">
          <Textarea rows={3} value={form.reflection_questions} onChange={(e) => set("reflection_questions", e.target.value)} />
        </Field>
        <Field label="Practical assignment">
          <Textarea rows={3} value={form.practical_assignment} onChange={(e) => set("practical_assignment", e.target.value)} />
        </Field>
        <Field label="Video link (optional)">
          <Input type="url" value={form.video_url} onChange={(e) => set("video_url", e.target.value)} placeholder="https://" />
        </Field>
        <CheckField label="Publish (students can see it)" checked={form.is_published} onChange={(v) => set("is_published", v)} />
        {error && <p className={styles.error}>{error}</p>}
        {msg && <p className={styles.success}>{msg}</p>}
        <div className={styles.row}>
          <Button type="submit" disabled={busy}>
            {editingId ? "Save changes" : "Add lesson"}
          </Button>
          {editingId && (
            <Button
              variant="outline"
              onClick={() => {
                setEditingId(null);
                setForm(empty);
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>

      <h2 className={styles.cardTitle}>Lessons ({lessons?.length ?? 0})</h2>
      {!lessons && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {lessons?.map((l) => (
        <div key={l.id} className={styles.card}>
          <div className={styles.spread}>
            <h3 className={styles.cardTitle}>
              Day {l.day_number}: {l.title}
            </h3>
            <span className={`${styles.badge} ${l.is_published ? styles.badgeApproved : styles.badgePending}`}>
              {l.is_published ? "Published" : "Draft"}
            </span>
          </div>
          <div className={styles.row}>
            <Button size="sm" variant="outline" onClick={() => void togglePublish(l)}>
              {l.is_published ? "Unpublish" : "Publish"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditingId(l.id);
                setForm({
                  day_number: String(l.day_number),
                  title: l.title,
                  intro: l.intro ?? "",
                  content: l.content ?? "",
                  scriptures: l.scriptures ?? "",
                  key_takeaways: l.key_takeaways ?? "",
                  reflection_questions: l.reflection_questions ?? "",
                  practical_assignment: l.practical_assignment ?? "",
                  video_url: l.video_url ?? "",
                  is_published: l.is_published,
                });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Edit
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void remove(l)}>
              Delete
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
