import React, { useCallback, useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Textarea } from "../../components/Textarea";
import { Spinner } from "../../components/Spinner";
import { CheckField, Field, ProgrammePicker } from "../../components/Field";
import { rest } from "../../helpers/supabaseAuth";
import { useProgrammes } from "../../helpers/useProgrammes";
import { DAY_TYPES, WEEKDAYS, dayTypeLabel, fmtDateTime, fromLocalInput, toLocalInput } from "../../helpers/academic";
import type { DayType, Lesson } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";

type Form = {
  day_number: string;
  week_number: string;
  weekday: string;
  day_type: DayType;
  title: string;
  intro: string;
  content: string;
  scriptures: string;
  key_takeaways: string;
  reflection_questions: string;
  practical_assignment: string;
  video_url: string;
  live_link: string;
  session_at: string;
  attendance_required: boolean;
  is_published: boolean;
};

const empty: Form = {
  day_number: "",
  week_number: "",
  weekday: "",
  day_type: "training",
  title: "",
  intro: "",
  content: "",
  scriptures: "",
  key_takeaways: "",
  reflection_questions: "",
  practical_assignment: "",
  video_url: "",
  live_link: "",
  session_at: "",
  attendance_required: true,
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
    const link = form.live_link.trim();
    if (link && !/^https?:\/\//i.test(link)) {
      setError("The live session link must start with https://");
      return;
    }
    const week = form.week_number.trim() ? Number(form.week_number) : null;
    if (week !== null && (!Number.isInteger(week) || week < 1)) {
      setError("Week number must be 1, 2, 3 …");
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
        week_number: week,
        weekday: nz(form.weekday),
        day_type: form.day_type,
        title: form.title.trim(),
        intro: nz(form.intro),
        content: nz(form.content),
        scriptures: nz(form.scriptures),
        key_takeaways: nz(form.key_takeaways),
        reflection_questions: nz(form.reflection_questions),
        practical_assignment: nz(form.practical_assignment),
        video_url: nz(form.video_url),
        live_link: link || null,
        session_at: fromLocalInput(form.session_at),
        attendance_required: form.attendance_required,
        is_published: form.is_published,
      };
      if (editingId) await rest(`/lessons?id=eq.${editingId}`, { method: "PATCH", body, prefer: "return=minimal" });
      else await rest(`/lessons`, { method: "POST", body, prefer: "return=minimal" });
      setMsg(editingId ? "Day updated." : "Day added.");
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

  const publishAll = async () => {
    const drafts = (lessons ?? []).filter((l) => !l.is_published).length;
    if (drafts === 0) return;
    if (!window.confirm(`Publish all ${drafts} draft days? Enrolled students will see them.`)) return;
    try {
      await rest(`/lessons?programme_id=eq.${selected}&is_published=eq.false`, {
        method: "PATCH",
        body: { is_published: true },
        prefer: "return=minimal",
      });
      setMsg(`${drafts} days published.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't publish the days.");
    }
  };

  const remove = async (l: Lesson) => {
    if (!window.confirm(`Delete Day ${l.day_number}: ${l.title}? Its attendance records will be deleted too.`)) return;
    try {
      await rest(`/lessons?id=eq.${l.id}`, { method: "DELETE", prefer: "return=minimal" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete the lesson.");
    }
  };

  if (!programmes) {
    return <div className={styles.centerMsg}>{loadError ? <p className={styles.error}>{loadError}</p> : <Spinner size="lg" />}</div>;
  }
  if (programmes.length === 0) return <div className={styles.centerMsg}>Create a programme first, then add its daily lessons.</div>;

  return (
    <div className={styles.list}>
      <ProgrammePicker programmes={programmes} value={selected} onChange={setSelected} />

      <form className={styles.card} onSubmit={save} noValidate>
        <h2 className={styles.cardTitle}>{editingId ? "Edit day" : "Add a day"}</h2>
        <p className={styles.muted}>
          Each day of the programme is one entry. Title, introduction and scriptures come from your curriculum. Everything here can be changed at any time.
        </p>
        <div className={styles.formGrid}>
          <Field label="Day number" hint="1 to 30. Each number can be used once.">
            <Input type="number" min={1} value={form.day_number} onChange={(e) => set("day_number", e.target.value)} />
          </Field>
          <Field label="Week number" hint="Used to group days under a week heading.">
            <Input type="number" min={1} value={form.week_number} onChange={(e) => set("week_number", e.target.value)} />
          </Field>
          <Field label="Weekday" hint="Just a label shown to students.">
            <select className="ui-select" value={form.weekday} onChange={(e) => set("weekday", e.target.value)}>
              <option value="">Not set</option>
              {WEEKDAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Type of day" hint="Training, prayer night, mentor meeting, final assessment or graduation.">
            <select className="ui-select" value={form.day_type} onChange={(e) => set("day_type", e.target.value as DayType)}>
              {DAY_TYPES.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Session focus (title)" hint="The topic for the day, for example: Identity in Christ and the new life.">
          <Input value={form.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Learning emphasis / activity" hint="A short summary of what students will learn or do that day.">
          <Textarea rows={3} value={form.intro} onChange={(e) => set("intro", e.target.value)} />
        </Field>
        <Field label="Scripture anchors" hint="For example: John 1:12; 2 Corinthians 5:17">
          <Textarea rows={2} value={form.scriptures} onChange={(e) => set("scriptures", e.target.value)} />
        </Field>

        <h3 className={styles.cardTitle} style={{ fontSize: "1.05rem" }}>
          Live session and attendance
        </h3>
        <Field label="Live session link" hint="Zoom, Google Meet or similar. Students see a Join button with this link in their portal.">
          <Input type="url" value={form.live_link} onChange={(e) => set("live_link", e.target.value)} placeholder="https://" />
        </Field>
        <Field
          label="Session start time"
          hint="Attendance is recorded from this time. A student who joins within the programme's attendance window (15 minutes by default) is marked present automatically."
        >
          <Input type="datetime-local" value={form.session_at} onChange={(e) => set("session_at", e.target.value)} />
        </Field>
        <CheckField
          label="Attendance counts for this day (untick for days that are not scored)"
          checked={form.attendance_required}
          onChange={(v) => set("attendance_required", v)}
        />

        <h3 className={styles.cardTitle} style={{ fontSize: "1.05rem" }}>
          Optional lesson material
        </h3>
        <Field label="Main teaching">
          <Textarea rows={6} value={form.content} onChange={(e) => set("content", e.target.value)} />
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
        <Field label="Recorded video link (optional)">
          <Input type="url" value={form.video_url} onChange={(e) => set("video_url", e.target.value)} placeholder="https://" />
        </Field>
        <CheckField label="Publish (enrolled students can see this day)" checked={form.is_published} onChange={(v) => set("is_published", v)} />
        {error && <p className={styles.error}>{error}</p>}
        {msg && <p className={styles.success}>{msg}</p>}
        <div className={styles.row}>
          <Button type="submit" disabled={busy}>
            {editingId ? "Save changes" : "Add day"}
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

      <div className={styles.spread}>
        <h2 className={styles.cardTitle}>Days ({lessons?.length ?? 0})</h2>
        {lessons && lessons.some((l) => !l.is_published) && (
          <Button size="sm" variant="outline" onClick={() => void publishAll()}>
            Publish all drafts
          </Button>
        )}
      </div>
      {!lessons && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {lessons?.map((l) => (
        <div key={l.id} className={styles.card}>
          <div className={styles.spread}>
            <div>
              <h3 className={styles.cardTitle}>
                Day {l.day_number}: {l.title}
              </h3>
              <span className={styles.appMeta}>
                {l.week_number ? `Week ${l.week_number} · ` : ""}
                {l.weekday ? `${l.weekday} · ` : ""}
                {dayTypeLabel(l.day_type)}
              </span>
            </div>
            <span className={`${styles.badge} ${l.is_published ? styles.badgeApproved : styles.badgePending}`}>
              {l.is_published ? "Published" : "Draft"}
            </span>
          </div>
          <span className={styles.appMeta}>
            {l.live_link ? "Live link set" : "No live link yet"} · Starts {fmtDateTime(l.session_at)} ·{" "}
            {l.attendance_required ? "Attendance counts" : "Attendance not scored"}
          </span>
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
                  week_number: l.week_number ? String(l.week_number) : "",
                  weekday: l.weekday ?? "",
                  day_type: l.day_type,
                  title: l.title,
                  intro: l.intro ?? "",
                  content: l.content ?? "",
                  scriptures: l.scriptures ?? "",
                  key_takeaways: l.key_takeaways ?? "",
                  reflection_questions: l.reflection_questions ?? "",
                  practical_assignment: l.practical_assignment ?? "",
                  video_url: l.video_url ?? "",
                  live_link: l.live_link ?? "",
                  session_at: toLocalInput(l.session_at),
                  attendance_required: l.attendance_required,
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
