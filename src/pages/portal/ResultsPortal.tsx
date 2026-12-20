import React, { useEffect, useState } from "react";
import { Spinner } from "../../components/Spinner";
import { rest, useAuth } from "../../helpers/supabaseAuth";
import { firstOf, letterGrade } from "../../helpers/academic";
import type { ExamResult, Grade } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";
import a from "../../components/Academic.module.css";

type ExamRow = ExamResult & { exams: { title: string; pass_mark: number } | null };
type SubRow = {
  id: string;
  assessments: { title: string; max_score: number; results_released: boolean } | null;
  submission_grades: Grade | Grade[] | null;
};

type Line = { key: string; kind: "Exam" | "Assignment"; title: string; score: number; total: number; pct: number; note: string };

export default function ResultsPortal() {
  const { session } = useAuth();
  const uid = session?.user.id ?? "";
  const [lines, setLines] = useState<Line[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [ex, sb] = await Promise.all([
          rest<ExamRow[]>(`/exam_results?select=*,exams(title,pass_mark)&student_id=eq.${uid}`),
          rest<SubRow[]>(`/submissions?select=id,assessments(title,max_score,results_released),submission_grades(score,feedback)&student_id=eq.${uid}`),
        ]);
        const out: Line[] = [];
        ex.forEach((r) =>
          out.push({
            key: `e-${r.attempt_id}`,
            kind: "Exam",
            title: r.exams?.title ?? "Exam",
            score: Number(r.score),
            total: Number(r.total),
            pct: Number(r.percentage),
            note: r.passed ? "Pass" : "Fail",
          }),
        );
        sb.forEach((s) => {
          const g = firstOf(s.submission_grades);
          if (!s.assessments || !s.assessments.results_released || !g || g.score === null) return;
          const total = Number(s.assessments.max_score);
          out.push({
            key: `a-${s.id}`,
            kind: "Assignment",
            title: s.assessments.title,
            score: Number(g.score),
            total,
            pct: total > 0 ? Math.round((Number(g.score) / total) * 100) : 0,
            note: g.feedback ?? "",
          });
        });
        if (!cancelled) setLines(out);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load your results.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  if (!lines) return <div className={styles.centerMsg}>{error ? <p className={styles.error}>{error}</p> : <Spinner size="lg" />}</div>;
  if (lines.length === 0)
    return <div className={styles.centerMsg}>No results yet. Your results appear here after the DMH team releases them.</div>;

  const avg = Math.round(lines.reduce((s, l) => s + l.pct, 0) / lines.length);

  return (
    <div className={styles.list}>
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Overall performance</h2>
        <span className={a.bigScore}>
          {avg}% · Grade {letterGrade(avg)}
        </span>
        <p className={styles.muted}>Average across {lines.length} released result{lines.length === 1 ? "" : "s"}.</p>
      </div>
      <div className={`${styles.card} ${a.tableWrap}`}>
        <table className={a.table}>
          <thead>
            <tr>
              <th>Item</th>
              <th>Type</th>
              <th>Score</th>
              <th>%</th>
              <th>Grade</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.key}>
                <td>{l.title}</td>
                <td>{l.kind}</td>
                <td>
                  {l.score}/{l.total}
                </td>
                <td>{l.pct}</td>
                <td>{letterGrade(l.pct)}</td>
                <td style={{ whiteSpace: "normal" }}>{l.note || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
