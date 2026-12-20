import React, { useCallback, useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Textarea } from "../../components/Textarea";
import { Spinner } from "../../components/Spinner";
import { CheckField, Field, ProgrammePicker } from "../../components/Field";
import { rest, rpc } from "../../helpers/supabaseAuth";
import { useProgrammes } from "../../helpers/useProgrammes";
import { downloadCsv, fmtDateTime, fromLocalInput, letterGrade, toLocalInput } from "../../helpers/academic";
import type { Exam, ExamQuestion, ExamResult } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";
import a from "../../components/Academic.module.css";

type Form = {
  title: string;
  instructions: string;
  duration_minutes: string;
  pass_mark: string;
  opens_at: string;
  closes_at: string;
  shuffle_questions: boolean;
  is_published: boolean;
};
const empty: Form = {
  title: "",
  instructions: "",
  duration_minutes: "30",
  pass_mark: "50",
  opens_at: "",
  closes_at: "",
  shuffle_questions: false,
  is_published: false,
};

type Key = { question_id: string; correct_option: number };

function QuestionsManager({ exam }: { exam: Exam }) {
  const [questions, setQuestions] = useState<ExamQuestion[] | null>(null);
  const [keys, setKeys] = useState<Key[]>([]);
  const [text, setText] = useState("");
  const [optionsText, setOptionsText] = useState("");
  const [correct, setCorrect] = useState("0");
  const [marks, setMarks] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const qs = await rest<ExamQuestion[]>(`/exam_questions?select=*&exam_id=eq.${exam.id}&order=position.asc`);
      setQuestions(qs);
      if (qs.length) {
        setKeys(await rest<Key[]>(`/exam_question_keys?select=question_id,correct_option&question_id=in.(${qs.map((q) => q.id).join(",")})`));
      } else setKeys([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load questions.");
    }
  }, [exam.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const options = optionsText
    .split("\n")
    .map((o) => o.trim())
    .filter(Boolean);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = Number(marks);
    const c = Number(correct);
    if (text.trim().length < 3) {
      setError("Please type the question.");
      return;
    }
    if (options.length < 2) {
      setError("Enter at least two answer options, one per line.");
      return;
    }
    if (!Number.isInteger(c) || c < 0 || c >= options.length) {
      setError("Choose which option is correct.");
      return;
    }
    if (!Number.isInteger(m) || m < 1) {
      setError("Marks must be a whole number of 1 or more.");
      return;
    }
    setBusy(true);
    setError(null);
    let createdId: string | null = null;
    try {
      const position = (questions ?? []).reduce((mx, q) => Math.max(mx, q.position), 0) + 1;
      const created = await rest<ExamQuestion[]>(`/exam_questions`, {
        method: "POST",
        body: { exam_id: exam.id, position, question_text: text.trim(), options, marks: m },
        prefer: "return=representation",
      });
      createdId = created[0]?.id ?? null;
      if (!createdId) throw new Error("The question could not be created.");
      await rest(`/exam_question_keys`, { method: "POST", body: { question_id: createdId, correct_option: c }, prefer: "return=minimal" });
      setText("");
      setOptionsText("");
      setCorrect("0");
      setMarks("1");
      await load();
    } catch (err) {
      if (createdId) {
        try {
          await rest(`/exam_questions?id=eq.${createdId}`, { method: "DELETE", prefer: "return=minimal" });
        } catch {
          // Nothing more can be done here; the admin can delete it from the list.
        }
      }
      setError(err instanceof Error ? err.message : "Couldn't add the question.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (q: ExamQuestion) => {
    if (!window.confirm("Delete this question?")) return;
    try {
      await rest(`/exam_question_keys?question_id=eq.${q.id}`, { method: "DELETE", prefer: "return=minimal" });
      await rest(`/exam_questions?id=eq.${q.id}`, { method: "DELETE", prefer: "return=minimal" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete the question.");
    }
  };

  const totalMarks = (questions ?? []).reduce((s, q) => s + q.marks, 0);

  return (
    <div className={styles.list}>
      <p className={styles.muted}>
        {questions?.length ?? 0} questions · {totalMarks} total marks
      </p>
      {!questions && <Spinner />}
      {questions?.map((q, i) => {
        const k = keys.find((x) => x.question_id === q.id);
        return (
          <div key={q.id} className={a.question}>
            <strong>
              {i + 1}. {q.question_text} <span className={styles.appMeta}>({q.marks} mark{q.marks === 1 ? "" : "s"})</span>
            </strong>
            <ol type="A" style={{ margin: 0, paddingLeft: "1.4rem" }}>
              {q.options.map((o, idx) => (
                <li key={idx} style={k?.correct_option === idx ? { fontWeight: 700, color: "var(--success)" } : undefined}>
                  {o}
                  {k?.correct_option === idx ? " ✓" : ""}
                </li>
              ))}
            </ol>
            <div>
              <Button size="sm" variant="ghost" onClick={() => void remove(q)}>
                Delete question
              </Button>
            </div>
          </div>
        );
      })}

      <form className={a.question} onSubmit={add} noValidate>
        <strong>Add a question</strong>
        <Field label="Question">
          <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        <Field label="Answer options (one per line)">
          <Textarea rows={4} value={optionsText} onChange={(e) => setOptionsText(e.target.value)} />
        </Field>
        <div className={styles.formGrid}>
          <Field label="Correct option">
            <select className="ui-select" value={correct} onChange={(e) => setCorrect(e.target.value)}>
              {options.length === 0 && <option value="0">Add options first</option>}
              {options.map((o, i) => (
                <option key={i} value={String(i)}>
                  {String.fromCharCode(65 + i)}. {o.slice(0, 40)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Marks">
            <Input type="number" min={1} value={marks} onChange={(e) => setMarks(e.target.value)} />
          </Field>
        </div>
        {error && <p className={styles.error}>{error}</p>}
        <div>
          <Button type="submit" size="sm" disabled={busy}>
            Add question
          </Button>
        </div>
      </form>
    </div>
  );
}

type ResultRow = ExamResult & { profiles: { full_name: string; email: string | null } | null };
type AttemptRow = { id: string; status: string; started_at: string; profiles: { full_name: string } | null };

function ResultsViewer({ exam }: { exam: Exam }) {
  const [results, setResults] = useState<ResultRow[] | null>(null);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [r, at] = await Promise.all([
        rest<ResultRow[]>(`/exam_results?select=*,profiles(full_name,email)&exam_id=eq.${exam.id}&order=percentage.desc`),
        rest<AttemptRow[]>(`/exam_attempts?select=id,status,started_at,profiles(full_name)&exam_id=eq.${exam.id}&status=eq.in_progress`),
      ]);
      setResults(r);
      setAttempts(at);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load results.");
    }
  }, [exam.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const finalise = async () => {
    setError(null);
    setMsg(null);
    try {
      const n = await rpc<number>("finalize_expired_attempts", { p_exam: exam.id });
      setMsg(n > 0 ? `${n} unsubmitted attempt(s) were graded from the saved answers.` : "No timed-out attempts needed grading.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't finalise attempts.");
    }
  };

  const exportCsv = () => {
    const data: (string | number)[][] = [["Student", "Email", "Score", "Total", "Percentage", "Grade", "Result"]];
    (results ?? []).forEach((r) =>
      data.push([r.profiles?.full_name ?? "", r.profiles?.email ?? "", r.score, r.total, r.percentage, letterGrade(r.percentage), r.passed ? "Pass" : "Fail"]),
    );
    downloadCsv(`${exam.title}-results.csv`, data);
  };

  const avg = results && results.length ? Math.round(results.reduce((s, r) => s + Number(r.percentage), 0) / results.length) : 0;

  return (
    <div className={styles.list}>
      {error && <p className={styles.error}>{error}</p>}
      {msg && <p className={styles.success}>{msg}</p>}
      {!results && !error && <Spinner />}
      {results && (
        <p className={styles.muted}>
          {results.length} submitted · {attempts.length} still in progress · class average {avg}%
        </p>
      )}
      <div className={styles.row}>
        <Button size="sm" variant="outline" onClick={() => void finalise()}>
          Grade timed-out attempts
        </Button>
        {results && results.length > 0 && (
          <Button size="sm" variant="outline" onClick={exportCsv}>
            Export (CSV)
          </Button>
        )}
      </div>
      {results && results.length > 0 && (
        <div className={a.tableWrap}>
          <table className={a.table}>
            <thead>
              <tr>
                <th>Student</th>
                <th>Score</th>
                <th>%</th>
                <th>Grade</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.attempt_id}>
                  <td>{r.profiles?.full_name ?? "Student"}</td>
                  <td>
                    {r.score}/{r.total}
                  </td>
                  <td>{r.percentage}</td>
                  <td>{letterGrade(Number(r.percentage))}</td>
                  <td>{r.passed ? "Pass" : "Fail"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {attempts.length > 0 && (
        <p className={styles.appMeta}>In progress: {attempts.map((x) => x.profiles?.full_name ?? "Student").join(", ")}</p>
      )}
    </div>
  );
}

export default function ExamsPanel() {
  const { programmes, selected, setSelected, error: loadError } = useProgrammes();
  const [exams, setExams] = useState<Exam[] | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState<{ id: string; view: "questions" | "results" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!selected) return;
    try {
      setExams(await rest<Exam[]>(`/exams?select=*&programme_id=eq.${selected}&order=created_at.desc`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load exams.");
    }
  }, [selected]);

  useEffect(() => {
    setExams(null);
    setOpen(null);
    void load();
  }, [load]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const dur = Number(form.duration_minutes);
    const pass = Number(form.pass_mark);
    if (form.title.trim().length < 2) {
      setError("Please enter the exam title.");
      return;
    }
    if (!Number.isInteger(dur) || dur < 1) {
      setError("Duration must be a whole number of minutes.");
      return;
    }
    if (Number.isNaN(pass) || pass < 0 || pass > 100) {
      setError("Pass mark must be between 0 and 100.");
      return;
    }
    const opens = fromLocalInput(form.opens_at);
    const closes = fromLocalInput(form.closes_at);
    if (opens && closes && new Date(closes) <= new Date(opens)) {
      setError("The closing time must be after the opening time.");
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
        duration_minutes: dur,
        pass_mark: pass,
        opens_at: opens,
        closes_at: closes,
        shuffle_questions: form.shuffle_questions,
        is_published: form.is_published,
      };
      if (editingId) await rest(`/exams?id=eq.${editingId}`, { method: "PATCH", body, prefer: "return=minimal" });
      else await rest(`/exams`, { method: "POST", body, prefer: "return=minimal" });
      setMsg(editingId ? "Exam updated." : "Exam created. Add questions, then publish it.");
      setForm(empty);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the exam.");
    } finally {
      setBusy(false);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    try {
      await rest(`/exams?id=eq.${id}`, { method: "PATCH", body, prefer: "return=minimal" });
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
        <h2 className={styles.cardTitle}>{editingId ? "Edit exam" : "Create an exam (CBT)"}</h2>
        <Field label="Title">
          <Input value={form.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Instructions for students">
          <Textarea rows={3} value={form.instructions} onChange={(e) => set("instructions", e.target.value)} />
        </Field>
        <div className={styles.formGrid}>
          <Field label="Time allowed (minutes)">
            <Input type="number" min={1} value={form.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} />
          </Field>
          <Field label="Pass mark (%)">
            <Input type="number" min={0} max={100} value={form.pass_mark} onChange={(e) => set("pass_mark", e.target.value)} />
          </Field>
          <Field label="Opens at (students see a countdown until then)">
            <Input type="datetime-local" value={form.opens_at} onChange={(e) => set("opens_at", e.target.value)} />
          </Field>
          <Field label="Closes at (last time to start)">
            <Input type="datetime-local" value={form.closes_at} onChange={(e) => set("closes_at", e.target.value)} />
          </Field>
        </div>
        <CheckField label="Shuffle question order for each student" checked={form.shuffle_questions} onChange={(v) => set("shuffle_questions", v)} />
        <CheckField label="Publish (activate) this exam" checked={form.is_published} onChange={(v) => set("is_published", v)} />
        {error && <p className={styles.error}>{error}</p>}
        {msg && <p className={styles.success}>{msg}</p>}
        <div className={styles.row}>
          <Button type="submit" disabled={busy}>
            {editingId ? "Save changes" : "Create exam"}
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

      <h2 className={styles.cardTitle}>Exams ({exams?.length ?? 0})</h2>
      {!exams && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {exams?.map((x) => (
        <div key={x.id} className={styles.card}>
          <div className={styles.spread}>
            <div>
              <h3 className={styles.cardTitle}>{x.title}</h3>
              <span className={styles.appMeta}>
                {x.duration_minutes} min · pass {x.pass_mark}% · opens {fmtDateTime(x.opens_at)} · closes {fmtDateTime(x.closes_at)}
              </span>
            </div>
            <div className={styles.row}>
              <span className={`${styles.badge} ${x.is_published ? styles.badgeApproved : styles.badgePending}`}>
                {x.is_published ? "Active" : "Draft"}
              </span>
              <span className={`${styles.badge} ${x.results_released ? styles.badgeApproved : styles.badgePending}`}>
                {x.results_released ? "Results released" : "Results hidden"}
              </span>
            </div>
          </div>
          <div className={styles.row}>
            <Button size="sm" variant="outline" onClick={() => void patch(x.id, { is_published: !x.is_published })}>
              {x.is_published ? "Deactivate" : "Activate"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => void patch(x.id, { results_released: !x.results_released })}>
              {x.results_released ? "Hide results" : "Release results"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(open?.id === x.id && open.view === "questions" ? null : { id: x.id, view: "questions" })}>
              Questions
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(open?.id === x.id && open.view === "results" ? null : { id: x.id, view: "results" })}>
              Results
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditingId(x.id);
                setForm({
                  title: x.title,
                  instructions: x.instructions ?? "",
                  duration_minutes: String(x.duration_minutes),
                  pass_mark: String(x.pass_mark),
                  opens_at: toLocalInput(x.opens_at),
                  closes_at: toLocalInput(x.closes_at),
                  shuffle_questions: x.shuffle_questions,
                  is_published: x.is_published,
                });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Edit
            </Button>
          </div>
          {open?.id === x.id && open.view === "questions" && <QuestionsManager exam={x} />}
          {open?.id === x.id && open.view === "results" && <ResultsViewer exam={x} />}
        </div>
      ))}
    </div>
  );
}
