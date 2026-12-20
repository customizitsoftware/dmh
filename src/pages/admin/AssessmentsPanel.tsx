import React, { useCallback, useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Textarea } from "../../components/Textarea";
import { Spinner } from "../../components/Spinner";
import { CheckField, Field, ProgrammePicker } from "../../components/Field";
import { rest, submissionFileUrl, useAuth } from "../../helpers/supabaseAuth";
import { useProgrammes } from "../../helpers/useProgrammes";
import { downloadCsv, firstOf, fmtDateTime, fromLocalInput, toLocalInput } from "../../helpers/academic";
import type { Assessment, Grade, Submission } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";

type SubRow = Submission & { profiles: { full_name: string; email: string | null } | null };

type Form = { title: string; instructions: string; due_at: string; max_score: string; allow_file_upload: boolean; is_published: boolean };
const empty: Form = { title: "", instructions: "", due_at: "", max_score: "100", allow_file_upload: true, is_published: false };

function SubmissionRow({ sub, max, onSaved }: { sub: SubRow; max: number; onSaved: () => void }) {
  const { profile } = useAuth();
  const grade: Grade | null = firstOf(sub.submission_grades);
  const [score, setScore] = useState(grade?.score != null ? String(grade.score) : "");
  const [feedback, setFeedback] = useState(grade?.feedback ?? "");
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getLink = async () => {
    if (!sub.file_path) return;
    setError(null);
    try {
      setLink(await submissionFileUrl(sub.file_path));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't open the file.");
    }
  };

  const save = async () => {
    const n = Number(score);
    if (score.trim() === "" || Number.isNaN(n) || n < 0 || n > max) {
      setError(`Enter a score between 0 and ${max}.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await rest(`/submission_grades?on_conflict=submission_id`, {
        method: "POST",
        body: { submission_id: sub.id, score: n, feedback: feedback.trim() || null, graded_by: profile?.id ?? null, graded_at: new Date().toISOString() },
        prefer: "resolution=merge-duplicates,return=minimal",
      });
      await rest(`/submissions?id=eq.${sub.id}`, { method: "PATCH", body: { status: "reviewed" }, prefer: "return=minimal" });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the grade.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.spread}>
        <div>
          <div className={styles.appName}>{sub.profiles?.full_name ?? "Student"}</div>
          <div className={styles.appMeta}>
            {sub.profiles?.email} · {fmtDateTime(sub.submitted_at)}
          </div>
        </div>
        <span className={`${styles.badge} ${sub.status === "reviewed" ? styles.badgeApproved : styles.badgePending}`}>{sub.status}</span>
      </div>
      {sub.response_text && <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{sub.response_text}</p>}
      {sub.file_path && (
        <div className={styles.row}>
          {link ? (
            <a href={link} target="_blank" rel="noreferrer">
              Open attached file
            </a>
          ) : (
            <Button size="sm" variant="outline" onClick={() => void getLink()}>
              Get file link
            </Button>
          )}
        </div>
      )}
      <div className={styles.formGrid}>
        <Field label={`Score (out of ${max})`}>
          <Input type="number" min={0} max={max} value={score} onChange={(e) => setScore(e.target.value)} />
        </Field>
        <Field label="Feedback">
          <Textarea rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </Field>
      </div>
      {error && <p className={styles.error}>{error}</p>}
      <div>
        <Button size="sm" disabled={busy} onClick={() => void save()}>
          Save grade
        </Button>
      </div>
    </div>
  );
}

function SubmissionsViewer({ assessment }: { assessment: Assessment }) {
  const [rows, setRows] = useState<SubRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(
        await rest<SubRow[]>(
          `/submissions?select=*,profiles(full_name,email),submission_grades(score,feedback)&assessment_id=eq.${assessment.id}&order=submitted_at.desc`,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load submissions.");
    }
  }, [assessment.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const exportCsv = () => {
    const data: (string | number)[][] = [["Student", "Email", "Submitted", "Status", "Score", "Out of", "Feedback"]];
    (rows ?? []).forEach((r) => {
      const g = firstOf(r.submission_grades);
      data.push([r.profiles?.full_name ?? "", r.profiles?.email ?? "", r.submitted_at, r.status, g?.score ?? "", assessment.max_score, g?.feedback ?? ""]);
    });
    downloadCsv(`${assessment.title}-grades.csv`, data);
  };

  return (
    <div className={styles.list}>
      {error && <p className={styles.error}>{error}</p>}
      {!rows && !error && <Spinner />}
      {rows && rows.length === 0 && <p className={styles.muted}>No submissions yet.</p>}
      {rows && rows.length > 0 && (
        <div>
          <Button size="sm" variant="outline" onClick={exportCsv}>
            Export grades (CSV)
          </Button>
        </div>
      )}
      {rows?.map((r) => (
        <SubmissionRow key={r.id} sub={r} max={assessment.max_score} onSaved={() => void load()} />
      ))}
    </div>
  );
}

export default function AssessmentsPanel() {
  const { programmes, selected, setSelected, error: loadError } = useProgrammes();
  const [items, setItems] = useState<Assessment[] | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!selected) return;
    try {
      setItems(await rest<Assessment[]>(`/assessments?select=*&programme_id=eq.${selected}&order=created_at.desc`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load assignments.");
    }
  }, [selected]);

  useEffect(() => {
    setItems(null);
    setOpenId(null);
    void load();
  }, [load]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const max = Number(form.max_score);
    if (form.title.trim().length < 2) {
      setError("Please enter a title.");
      return;
    }
    if (!(max > 0)) {
      setError("Maximum score must be more than 0.");
      return;
    }
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const body = {
        programme_id: selected,
        title: form.title.trim(),
        instructions: form.instructions.trim() || null,
        due_at: fromLocalInput(form.due_at),
        max_score: max,
        allow_file_upload: form.allow_file_upload,
        is_published: form.is_published,
      };
      if (editingId) await rest(`/assessments?id=eq.${editingId}`, { method: "PATCH", body, prefer: "return=minimal" });
      else await rest(`/assessments`, { method: "POST", body, prefer: "return=minimal" });
      setMsg(editingId ? "Assignment updated." : "Assignment created.");
      setForm(empty);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the assignment.");
    } finally {
      setBusy(false);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    try {
      await rest(`/assessments?id=eq.${id}`, { method: "PATCH", body, prefer: "return=minimal" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update.");
    }
  };

  if (!programmes) {
    return <div className={styles.centerMsg}>{loadError ? <p className={styles.error}>{loadError}</p> : <Spinner size="lg" />}</div>;
  }
  if (programmes.length === 0) return <div className={styles.centerMsg}>Create a programme first.</div>;

  return (
    <div className={styles.list}>
      <ProgrammePicker programmes={programmes} value={selected} onChange={setSelected} />

      <form className={styles.card} onSubmit={save} noValidate>
        <h2 className={styles.cardTitle}>{editingId ? "Edit assignment" : "Create an assignment"}</h2>
        <Field label="Title">
          <Input value={form.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Instructions">
          <Textarea rows={4} value={form.instructions} onChange={(e) => set("instructions", e.target.value)} />
        </Field>
        <div className={styles.formGrid}>
          <Field label="Due date and time">
            <Input type="datetime-local" value={form.due_at} onChange={(e) => set("due_at", e.target.value)} />
          </Field>
          <Field label="Maximum score">
            <Input type="number" min={1} value={form.max_score} onChange={(e) => set("max_score", e.target.value)} />
          </Field>
        </div>
        <CheckField label="Students may attach a file" checked={form.allow_file_upload} onChange={(v) => set("allow_file_upload", v)} />
        <CheckField label="Publish (students can see it)" checked={form.is_published} onChange={(v) => set("is_published", v)} />
        {error && <p className={styles.error}>{error}</p>}
        {msg && <p className={styles.success}>{msg}</p>}
        <div className={styles.row}>
          <Button type="submit" disabled={busy}>
            {editingId ? "Save changes" : "Create assignment"}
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

      <h2 className={styles.cardTitle}>Assignments ({items?.length ?? 0})</h2>
      {!items && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {items?.map((a) => (
        <div key={a.id} className={styles.card}>
          <div className={styles.spread}>
            <div>
              <h3 className={styles.cardTitle}>{a.title}</h3>
              <span className={styles.appMeta}>
                Due {fmtDateTime(a.due_at)} · {a.max_score} marks
              </span>
            </div>
            <div className={styles.row}>
              <span className={`${styles.badge} ${a.is_published ? styles.badgeApproved : styles.badgePending}`}>
                {a.is_published ? "Published" : "Draft"}
              </span>
              <span className={`${styles.badge} ${a.results_released ? styles.badgeApproved : styles.badgePending}`}>
                {a.results_released ? "Results released" : "Results hidden"}
              </span>
            </div>
          </div>
          <div className={styles.row}>
            <Button size="sm" variant="outline" onClick={() => void patch(a.id, { is_published: !a.is_published })}>
              {a.is_published ? "Unpublish" : "Publish"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => void patch(a.id, { results_released: !a.results_released })}>
              {a.results_released ? "Hide results" : "Release results"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpenId(openId === a.id ? null : a.id)}>
              {openId === a.id ? "Close submissions" : "Submissions & grading"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditingId(a.id);
                setForm({
                  title: a.title,
                  instructions: a.instructions ?? "",
                  due_at: toLocalInput(a.due_at),
                  max_score: String(a.max_score),
                  allow_file_upload: a.allow_file_upload,
                  is_published: a.is_published,
                });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Edit
            </Button>
          </div>
          {openId === a.id && <SubmissionsViewer assessment={a} />}
        </div>
      ))}
    </div>
  );
}
