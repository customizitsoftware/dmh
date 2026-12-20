import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { Button } from "../../components/Button";
import { Spinner } from "../../components/Spinner";
import { RequireAuth } from "../../components/RequireAuth";
import { rest, rpc } from "../../helpers/supabaseAuth";
import { formatClock, formatCountdown, getServerOffset, seededShuffle } from "../../helpers/academic";
import type { Exam, ExamAttempt, ExamQuestion } from "../../helpers/academic";
import { useServerNow } from "../../helpers/useServerNow";
import styles from "../../components/Dashboard.module.css";
import a from "../../components/Academic.module.css";

type Phase = "loading" | "intro" | "running" | "done" | "error";

function Runner({
  exam,
  attempt,
  questions,
  offset,
  onDone,
}: {
  exam: Exam;
  attempt: ExamAttempt;
  questions: ExamQuestion[];
  offset: number;
  onDone: () => void;
}) {
  const now = useServerNow(offset);
  const [answers, setAnswers] = useState<Record<string, number>>(attempt.answers ?? {});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answersRef = useRef(answers);
  const submittedRef = useRef(false);
  answersRef.current = answers;

  const endsAt = new Date(attempt.started_at).getTime() + exam.duration_minutes * 60000;
  const remaining = Math.max(0, Math.floor((endsAt - now) / 1000));

  useEffect(() => {
    const id = window.setTimeout(() => {
      rpc("save_exam_progress", { p_attempt_id: attempt.id, p_answers: answers }).catch(() => undefined);
    }, 3000);
    return () => window.clearTimeout(id);
  }, [answers, attempt.id]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      await rpc("submit_exam", { p_attempt_id: attempt.id, p_answers: answersRef.current });
      onDone();
    } catch (err) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Couldn't submit. Check your connection and try again.");
    }
  }, [attempt.id, onDone]);

  useEffect(() => {
    if (remaining <= 0) void submit();
  }, [remaining, submit]);

  const answered = questions.filter((q) => answers[q.id] !== undefined).length;

  const confirmSubmit = () => {
    const left = questions.length - answered;
    const text = left > 0 ? `You have ${left} unanswered question${left === 1 ? "" : "s"}. Submit anyway?` : "Submit your exam now?";
    if (window.confirm(text)) void submit();
  };

  return (
    <div className={styles.list}>
      <div className={`${a.timer} ${remaining <= 300 ? a.timerLow : ""}`}>
        <span>
          {answered}/{questions.length} answered
        </span>
        <span className={a.timerClock} aria-live="off">
          {formatClock(remaining)}
        </span>
      </div>
      {questions.map((q, i) => (
        <div key={q.id} className={a.question}>
          <strong>
            {i + 1}. {q.question_text}
          </strong>
          <span className={styles.appMeta}>
            {q.marks} mark{q.marks === 1 ? "" : "s"}
          </span>
          {q.options.map((o, idx) => (
            <label key={idx} className={`${a.option} ${answers[q.id] === idx ? a.optionOn : ""}`}>
              <input
                type="radio"
                name={`q-${q.id}`}
                checked={answers[q.id] === idx}
                disabled={submitting}
                onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
              />
              <span>{o}</span>
            </label>
          ))}
        </div>
      ))}
      {error && <p className={styles.error}>{error}</p>}
      <div>
        <Button disabled={submitting} onClick={confirmSubmit}>
          {submitting ? "Submitting…" : "Submit exam"}
        </Button>
      </div>
    </div>
  );
}

function ExamRoomInner() {
  const { examId } = useParams();
  const [phase, setPhase] = useState<Phase>("loading");
  const [exam, setExam] = useState<Exam | null>(null);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const now = useServerNow(offset);

  const loadQuestions = useCallback(async (ex: Exam, at: ExamAttempt) => {
    const qs = await rest<ExamQuestion[]>(`/exam_questions?select=*&exam_id=eq.${ex.id}&order=position.asc`);
    setQuestions(ex.shuffle_questions ? seededShuffle(qs, at.id) : qs);
  }, []);

  useEffect(() => {
    if (!examId) return;
    let cancelled = false;
    (async () => {
      try {
        const off = await getServerOffset();
        const [ex, at] = await Promise.all([
          rest<Exam>(`/exams?select=*&id=eq.${examId}`, { single: true }),
          rest<ExamAttempt[]>(`/exam_attempts?select=*&exam_id=eq.${examId}`),
        ]);
        if (cancelled) return;
        setOffset(off);
        setExam(ex);
        const existing = at[0] ?? null;
        setAttempt(existing);
        if (existing && existing.status === "submitted") {
          setPhase("done");
        } else if (existing) {
          const endsAt = new Date(existing.started_at).getTime() + ex.duration_minutes * 60000;
          if (Date.now() + off >= endsAt) {
            await rpc("submit_exam", { p_attempt_id: existing.id, p_answers: existing.answers ?? {} });
            if (!cancelled) setPhase("done");
          } else {
            await loadQuestions(ex, existing);
            if (!cancelled) setPhase("running");
          }
        } else {
          setPhase("intro");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Couldn't open this exam.");
          setPhase("error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [examId, loadQuestions]);

  const start = async () => {
    if (!exam) return;
    setStarting(true);
    setError(null);
    try {
      const at = await rpc<ExamAttempt>("start_exam", { p_exam_id: exam.id });
      await loadQuestions(exam, at);
      setAttempt(at);
      setPhase("running");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start the exam.");
    } finally {
      setStarting(false);
    }
  };

  const opensAt = exam?.opens_at ? new Date(exam.opens_at).getTime() : null;
  const closesAt = exam?.closes_at ? new Date(exam.closes_at).getTime() : null;
  const notOpen = opensAt !== null && now < opensAt;
  const closed = closesAt !== null && now > closesAt;

  return (
    <section className={styles.page}>
      <title>Exam | DMH – Discipleship and Mentorship Hub</title>
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <h1 className={styles.title}>{exam?.title ?? "Exam"}</h1>
            {exam && phase !== "running" && (
              <p className={styles.sub}>
                {exam.duration_minutes} minutes · pass mark {exam.pass_mark}%
              </p>
            )}
          </div>
          {phase !== "running" && (
            <Button asChild variant="outline" size="sm">
              <Link to="/portal">Back to portal</Link>
            </Button>
          )}
        </div>

        {phase === "loading" && (
          <div className={styles.centerMsg}>
            <Spinner size="lg" />
          </div>
        )}
        {phase === "error" && <p className={styles.error}>{error}</p>}

        {phase === "intro" && exam && (
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Before you begin</h2>
            {exam.instructions && <p className={a.pre}>{exam.instructions}</p>}
            <ul className={styles.muted} style={{ paddingLeft: "1.2rem", margin: 0 }}>
              <li>You have {exam.duration_minutes} minutes once you press Start. The clock cannot be paused.</li>
              <li>Your answers are saved automatically. If time runs out, your exam is submitted for you.</li>
              <li>Your result will not be shown here. It appears in your portal after the DMH team releases results.</li>
            </ul>
            {notOpen && opensAt !== null && <p className={styles.appMeta}>This exam opens in {formatCountdown((opensAt - now) / 1000)}.</p>}
            {closed && <p className={styles.error}>This exam has closed.</p>}
            {error && <p className={styles.error}>{error}</p>}
            <div>
              <Button disabled={starting || notOpen || closed} onClick={() => void start()}>
                {starting ? "Starting…" : "Start exam"}
              </Button>
            </div>
          </div>
        )}

        {phase === "running" && exam && attempt && (
          <Runner exam={exam} attempt={attempt} questions={questions} offset={offset} onDone={() => setPhase("done")} />
        )}

        {phase === "done" && (
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Exam submitted</h2>
            <p className={styles.muted}>
              Thank you. Your answers have been recorded. Your result will appear in your portal once the DMH team releases the results.
            </p>
            <div>
              <Button asChild>
                <Link to="/portal">Back to portal</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function ExamRoomPage() {
  return (
    <RequireAuth roles={["student", "mentor"]}>
      <ExamRoomInner />
    </RequireAuth>
  );
}
