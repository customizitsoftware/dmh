import React, { useCallback, useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { Textarea } from "../../components/Textarea";
import { Spinner } from "../../components/Spinner";
import { rest, uploadSubmissionFile, useAuth } from "../../helpers/supabaseAuth";
import { firstOf, fmtDateTime } from "../../helpers/academic";
import type { Assessment, Submission } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";

function AssignmentCard({ item, sub, uid, onSaved }: { item: Assessment; sub: Submission | null; uid: string; onSaved: () => void }) {
  const [text, setText] = useState(sub?.response_text ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [editing, setEditing] = useState(!sub);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pastDue = item.due_at ? Date.now() > new Date(item.due_at).getTime() : false;
  const grade = item.results_released ? firstOf(sub?.submission_grades) : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !file && !sub?.file_path) {
      setError("Write your answer or attach a file first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      let path = sub?.file_path ?? null;
      if (file) path = await uploadSubmissionFile(file);
      const body = { response_text: text.trim() || null, file_path: path };
      if (sub) {
        await rest(`/submissions?id=eq.${sub.id}`, {
          method: "PATCH",
          body: { ...body, updated_at: new Date().toISOString() },
          prefer: "return=minimal",
        });
      } else {
        await rest(`/submissions`, {
          method: "POST",
          body: { ...body, assessment_id: item.id, student_id: uid, status: "submitted" },
          prefer: "return=minimal",
        });
      }
      setFile(null);
      setEditing(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't submit your work.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.spread}>
        <div>
          <h3 className={styles.cardTitle}>{item.title}</h3>
          <span className={styles.appMeta}>
            Due {fmtDateTime(item.due_at)} · {item.max_score} marks
          </span>
        </div>
        <span className={`${styles.badge} ${sub ? styles.badgeApproved : pastDue ? styles.badgeRejected : styles.badgePending}`}>
          {sub ? "Submitted" : pastDue ? "Overdue" : "Not submitted"}
        </span>
      </div>
      {item.instructions && <p className={styles.muted} style={{ whiteSpace: "pre-wrap" }}>{item.instructions}</p>}

      {grade && (
        <div className={styles.success}>
          Score: {grade.score ?? "—"} / {item.max_score}
          {grade.feedback ? ` — ${grade.feedback}` : ""}
        </div>
      )}
      {sub && !grade && <p className={styles.appMeta}>Submitted {fmtDateTime(sub.submitted_at)}. Your result will appear here once it is released.</p>}
      {sub && item.results_released && !grade && <p className={styles.appMeta}>Not graded yet.</p>}

      {editing && !pastDue && (
        <form className={styles.list} onSubmit={submit} noValidate>
          <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your answer here" />
          {item.allow_file_upload && (
            <label className={styles.appMeta}>
              Attach a file (max 10 MB)
              <input type="file" className="ui-input" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          )}
          {sub?.file_path && !file && <p className={styles.appMeta}>A file is already attached. Choose a new one to replace it.</p>}
          {error && <p className={styles.error}>{error}</p>}
          <div className={styles.row}>
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? "Submitting…" : sub ? "Update submission" : "Submit"}
            </Button>
            {sub && (
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      )}
      {!editing && sub && !pastDue && !item.results_released && (
        <div>
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Edit submission
          </Button>
        </div>
      )}
      {!sub && pastDue && <p className={styles.error}>The deadline has passed. Please contact your mentor.</p>}
    </div>
  );
}

export default function AssignmentsPortal({ programmeId }: { programmeId: string }) {
  const { session } = useAuth();
  const uid = session?.user.id ?? "";
  const [items, setItems] = useState<Assessment[] | null>(null);
  const [subs, setSubs] = useState<Submission[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, mine] = await Promise.all([
        rest<Assessment[]>(`/assessments?select=*&programme_id=eq.${programmeId}&order=due_at.asc.nullslast`),
        rest<Submission[]>(`/submissions?select=*,submission_grades(score,feedback)&student_id=eq.${uid}`),
      ]);
      setItems(list);
      setSubs(mine);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your assignments.");
    }
  }, [programmeId, uid]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!items) return <div className={styles.centerMsg}>{error ? <p className={styles.error}>{error}</p> : <Spinner size="lg" />}</div>;
  if (items.length === 0) return <div className={styles.centerMsg}>No assignments yet. They will appear here when they are published.</div>;

  return (
    <div className={styles.list}>
      {error && <p className={styles.error}>{error}</p>}
      {items.map((it) => (
        <AssignmentCard key={it.id} item={it} sub={subs.find((s) => s.assessment_id === it.id) ?? null} uid={uid} onSaved={() => void load()} />
      ))}
    </div>
  );
}
