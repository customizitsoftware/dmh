import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import { Spinner } from "../../components/Spinner";
import { rest, useAuth } from "../../helpers/supabaseAuth";
import { fmtDateTime, formatClock, formatCountdown, getServerOffset, letterGrade } from "../../helpers/academic";
import type { Exam, ExamAttempt, ExamResult } from "../../helpers/academic";
import { useServerNow } from "../../helpers/useServerNow";
import styles from "../../components/Dashboard.module.css";

function ExamCard({ exam, attempt, result, now }: { exam: Exam; attempt: ExamAttempt | null; result: ExamResult | null; now: number }) {
  const opensAt = exam.opens_at ? new Date(exam.opens_at).getTime() : null;
  const closesAt = exam.closes_at ? new Date(exam.closes_at).getTime() : null;
  const notOpen = opensAt !== null && now < opensAt;
  const closed = closesAt !== null && now > closesAt;
  const endsAt = attempt ? new Date(attempt.started_at).getTime() + exam.duration_minutes * 60000 : 0;
  const timeLeft = attempt ? (endsAt - now) / 1000 : 0;

  let action: React.ReactNode = null;
  let badge = "";
  let badgeClass = styles.badgePending;

  if (result) {
    badge = result.passed ? "Passed" : "Completed";
    badgeClass = result.passed ? styles.badgeApproved : styles.badgeRejected;
    action = (
      <p className={styles.success}>
        Score: {result.score}/{result.total} ({result.percentage}%) · Grade {letterGrade(Number(result.percentage))} · {result.passed ? "Pass" : "Fail"}
      </p>
    );
  } else if (attempt && attempt.status === "submitted") {
    badge = "Submitted";
    badgeClass = styles.badgeApproved;
    action = <p className={styles.appMeta}>Your exam was submitted. Your result will appear here once it is released.</p>;
  } else if (attempt && attempt.status === "in_progress") {
    badge = timeLeft > 0 ? "In progress" : "Time is up";
    action = (
      <div className={styles.row}>
        <Button asChild size="sm">
          <Link to={`/portal/exam/${exam.id}`}>{timeLeft > 0 ? `Resume exam (${formatClock(timeLeft)} left)` : "Finish and submit"}</Link>
        </Button>
      </div>
    );
  } else if (notOpen && opensAt !== null) {
    badge = "Not open yet";
    action = <p className={styles.appMeta}>Opens in {formatCountdown((opensAt - now) / 1000)}</p>;
  } else if (closed) {
    badge = "Closed";
    badgeClass = styles.badgeRejected;
    action = <p className={styles.appMeta}>This exam has closed.</p>;
  } else {
    badge = "Open";
    badgeClass = styles.badgeApproved;
    action = (
      <div className={styles.row}>
        <Button asChild size="sm">
          <Link to={`/portal/exam/${exam.id}`}>Start exam</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <div className={styles.spread}>
        <div>
          <h3 className={styles.cardTitle}>{exam.title}</h3>
          <span className={styles.appMeta}>
            {exam.duration_minutes} minutes · pass mark {exam.pass_mark}%
          </span>
        </div>
        <span className={`${styles.badge} ${badgeClass}`}>{badge}</span>
      </div>
      {exam.instructions && <p className={styles.muted} style={{ whiteSpace: "pre-wrap" }}>{exam.instructions}</p>}
      {exam.opens_at && <span className={styles.appMeta}>Opens {fmtDateTime(exam.opens_at)}</span>}
      {exam.closes_at && <span className={styles.appMeta}>Closes {fmtDateTime(exam.closes_at)}</span>}
      {action}
    </div>
  );
}

export default function ExamsPortal({ programmeId }: { programmeId: string }) {
  const { session } = useAuth();
  const uid = session?.user.id ?? "";
  const [exams, setExams] = useState<Exam[] | null>(null);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const now = useServerNow(offset);

  const load = useCallback(async () => {
    try {
      const [list, at, rs, off] = await Promise.all([
        rest<Exam[]>(`/exams?select=*&programme_id=eq.${programmeId}&order=opens_at.asc.nullsfirst`),
        rest<ExamAttempt[]>(`/exam_attempts?select=*&student_id=eq.${uid}`),
        rest<ExamResult[]>(`/exam_results?select=*&student_id=eq.${uid}`),
        getServerOffset(),
      ]);
      setExams(list);
      setAttempts(at);
      setResults(rs);
      setOffset(off);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your exams.");
    }
  }, [programmeId, uid]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!exams) return <div className={styles.centerMsg}>{error ? <p className={styles.error}>{error}</p> : <Spinner size="lg" />}</div>;
  if (exams.length === 0) return <div className={styles.centerMsg}>No exams are active right now.</div>;

  return (
    <div className={styles.list}>
      {error && <p className={styles.error}>{error}</p>}
      {exams.map((x) => (
        <ExamCard
          key={x.id}
          exam={x}
          attempt={attempts.find((a) => a.exam_id === x.id) ?? null}
          result={results.find((r) => r.exam_id === x.id) ?? null}
          now={now}
        />
      ))}
    </div>
  );
}
