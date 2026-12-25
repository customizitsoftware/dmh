import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "../../components/Button";
import { Spinner } from "../../components/Spinner";
import { ProgrammePicker } from "../../components/Field";
import { rest, useAuth } from "../../helpers/supabaseAuth";
import { useProgrammes } from "../../helpers/useProgrammes";
import { attendancePoints, dayTypeLabel, downloadCsv, fmtDateTime } from "../../helpers/academic";
import type { AttendanceRow, AttendanceStatus, Lesson } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";
import a from "../../components/Academic.module.css";

type Student = { id: string; full_name: string; email: string | null };

const STATUS_LABEL: Record<AttendanceStatus, string> = { present: "Present", absent: "Absent", excused: "Excused" };

function useRoster(programmeId: string) {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!programmeId) return;
    let cancelled = false;
    setStudents(null);
    (async () => {
      try {
        const en = await rest<{ user_id: string }[]>(`/enrollments?select=user_id&programme_id=eq.${programmeId}&status=eq.active`);
        const ids = en.map((e) => e.user_id);
        const people = ids.length
          ? await rest<Student[]>(`/profiles?select=id,full_name,email&id=in.(${ids.join(",")})&order=full_name.asc`)
          : [];
        if (!cancelled) setStudents(people);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load the class list.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [programmeId]);
  return { students, error };
}

function MarkDay({ programmeId, lessons }: { programmeId: string; lessons: Lesson[] }) {
  const { profile } = useAuth();
  const { students, error: rosterError } = useRoster(programmeId);
  const [lessonId, setLessonId] = useState("");
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLessonId((cur) => (cur && lessons.some((l) => l.id === cur) ? cur : (lessons[0]?.id ?? "")));
  }, [lessons]);

  const loadRows = useCallback(async () => {
    if (!lessonId) return;
    try {
      setRows(await rest<AttendanceRow[]>(`/attendance?select=*&lesson_id=eq.${lessonId}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load attendance.");
    }
  }, [lessonId]);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const lesson = lessons.find((l) => l.id === lessonId) ?? null;
  const byStudent = useMemo(() => new Map(rows.map((r) => [r.student_id, r])), [rows]);

  const mark = async (studentIds: string[], status: AttendanceStatus) => {
    if (!lessonId || studentIds.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const now = new Date().toISOString();
      await rest(`/attendance?on_conflict=lesson_id,student_id`, {
        method: "POST",
        body: studentIds.map((sid) => ({ lesson_id: lessonId, student_id: sid, status, marked_by: profile?.id ?? null, marked_at: now })),
        prefer: "resolution=merge-duplicates,return=minimal",
      });
      await loadRows();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save attendance.");
    } finally {
      setBusy(false);
    }
  };

  const counts = { present: 0, absent: 0, excused: 0 };
  (students ?? []).forEach((s) => {
    const st = byStudent.get(s.id)?.status;
    if (st) counts[st] += 1;
  });
  const unmarked = (students?.length ?? 0) - counts.present - counts.absent - counts.excused;

  return (
    <div className={styles.list}>
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Mark attendance for a day</h2>
        <p className={styles.muted}>
          Students who tap Join live session within the attendance window are marked present automatically. Use the buttons below to mark or correct anyone.
        </p>
        <select className="ui-select" value={lessonId} onChange={(e) => setLessonId(e.target.value)} aria-label="Day">
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              Day {l.day_number}: {l.title.slice(0, 50)}
            </option>
          ))}
        </select>
        {lesson && (
          <span className={styles.appMeta}>
            {lesson.weekday ?? ""} · {dayTypeLabel(lesson.day_type)} · Starts {fmtDateTime(lesson.session_at)} ·{" "}
            {lesson.attendance_required ? "Attendance counts" : "Attendance not scored"}
          </span>
        )}
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {rosterError && <p className={styles.error}>{rosterError}</p>}
      {!students && !rosterError && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {students && students.length === 0 && <div className={styles.centerMsg}>No students are enrolled in this programme yet.</div>}

      {students && students.length > 0 && (
        <>
          <div className={styles.row}>
            <span className={`${styles.badge} ${styles.badgeApproved}`}>{counts.present} present</span>
            <span className={`${styles.badge} ${styles.badgeRejected}`}>{counts.absent} absent</span>
            <span className={`${styles.badge} ${styles.badgePending}`}>{counts.excused} excused</span>
            <span className={styles.appMeta}>{unmarked} not marked</span>
          </div>
          <div className={styles.row}>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Mark every enrolled student present for this day?")) void mark(students.map((s) => s.id), "present");
              }}
            >
              Mark everyone present
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy || unmarked === 0}
              onClick={() => void mark(students.filter((s) => !byStudent.has(s.id)).map((s) => s.id), "absent")}
            >
              Mark everyone not yet marked as absent
            </Button>
          </div>
          {students.map((s) => {
            const r = byStudent.get(s.id);
            return (
              <div key={s.id} className={styles.card}>
                <div className={styles.spread}>
                  <div>
                    <div className={styles.appName}>{s.full_name || "(no name)"}</div>
                    <div className={styles.appMeta}>
                      {s.email}
                      {r?.joined_at ? ` · joined ${fmtDateTime(r.joined_at)}` : ""}
                    </div>
                  </div>
                  {r && (
                    <span
                      className={`${styles.badge} ${
                        r.status === "present" ? styles.badgeApproved : r.status === "absent" ? styles.badgeRejected : styles.badgePending
                      }`}
                    >
                      {STATUS_LABEL[r.status]}
                    </span>
                  )}
                </div>
                <div className={a.statusRow}>
                  {(["present", "absent", "excused"] as const).map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={r?.status === st ? "primary" : "outline"}
                      disabled={busy}
                      onClick={() => void mark([s.id], st)}
                    >
                      {STATUS_LABEL[st]}
                    </Button>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

function Report({ programmeId, lessons }: { programmeId: string; lessons: Lesson[] }) {
  const { students, error: rosterError } = useRoster(programmeId);
  const [rows, setRows] = useState<AttendanceRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ids = lessons.map((l) => l.id);
        const data = ids.length ? await rest<AttendanceRow[]>(`/attendance?select=*&lesson_id=in.(${ids.join(",")})`) : [];
        if (!cancelled) setRows(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load the report.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lessons]);

  const required = useMemo(() => new Set(lessons.filter((l) => l.attendance_required).map((l) => l.id)), [lessons]);
  const heldDays = useMemo(() => {
    const held = new Set<string>();
    (rows ?? []).forEach((r) => {
      if (required.has(r.lesson_id) && (r.marked_by || r.status === "present")) held.add(r.lesson_id);
    });
    return held;
  }, [rows, required]);

  const table = useMemo(() => {
    return (students ?? []).map((s) => {
      let present = 0;
      let excused = 0;
      let absent = 0;
      heldDays.forEach((lid) => {
        const r = (rows ?? []).find((x) => x.lesson_id === lid && x.student_id === s.id);
        if (r?.status === "present") present += 1;
        else if (r?.status === "excused") excused += 1;
        else absent += 1;
      });
      return { s, present, excused, absent, ...attendancePoints(present, absent) };
    });
  }, [students, rows, heldDays]);

  const exportCsv = () => {
    const data: (string | number)[][] = [["Student", "Email", "Present", "Absent", "Excused", "Days held", "Attendance %", "Points (out of 20)"]];
    table.forEach((t) => data.push([t.s.full_name, t.s.email ?? "", t.present, t.absent, t.excused, heldDays.size, t.pct, t.points]));
    downloadCsv("attendance-report.csv", data);
  };

  if (!rows || !students) return <div className={styles.centerMsg}>{error || rosterError ? <p className={styles.error}>{error ?? rosterError}</p> : <Spinner size="lg" />}</div>;

  return (
    <div className={styles.list}>
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Attendance report</h2>
        <p className={styles.muted}>
          Points = (days attended ÷ days required) × 20. Excused days are left out. Right now this counts the {heldDays.size} required day(s) that have attendance recorded,
          so the points show where each student stands so far.
        </p>
        <div>
          <Button size="sm" variant="outline" onClick={exportCsv}>
            Export (CSV)
          </Button>
        </div>
      </div>
      {table.length === 0 && <div className={styles.centerMsg}>No enrolled students yet.</div>}
      {table.length > 0 && (
        <div className={`${styles.card} ${a.tableWrap}`}>
          <table className={a.table}>
            <thead>
              <tr>
                <th>Student</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Excused</th>
                <th>%</th>
                <th>Points / 20</th>
              </tr>
            </thead>
            <tbody>
              {table.map((t) => (
                <tr key={t.s.id}>
                  <td>{t.s.full_name || t.s.email}</td>
                  <td>{t.present}</td>
                  <td>{t.absent}</td>
                  <td>{t.excused}</td>
                  <td>{t.pct}</td>
                  <td>{t.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AttendancePanel() {
  const { programmes, selected, setSelected, error: loadError } = useProgrammes();
  const [lessons, setLessons] = useState<Lesson[] | null>(null);
  const [view, setView] = useState<"mark" | "report">("mark");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setLessons(null);
    rest<Lesson[]>(`/lessons?select=*&programme_id=eq.${selected}&order=day_number.asc`)
      .then((l) => {
        if (!cancelled) setLessons(l);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load the days.");
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  if (!programmes) return <div className={styles.centerMsg}>{loadError ? <p className={styles.error}>{loadError}</p> : <Spinner size="lg" />}</div>;
  if (programmes.length === 0) return <div className={styles.centerMsg}>Create a programme first.</div>;

  return (
    <div className={styles.list}>
      <ProgrammePicker programmes={programmes} value={selected} onChange={setSelected} />
      <div className={styles.row}>
        <Button size="sm" variant={view === "mark" ? "primary" : "outline"} onClick={() => setView("mark")}>
          Mark a day
        </Button>
        <Button size="sm" variant={view === "report" ? "primary" : "outline"} onClick={() => setView("report")}>
          Report
        </Button>
      </div>
      {error && <p className={styles.error}>{error}</p>}
      {!lessons && !error && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {lessons && lessons.length === 0 && <div className={styles.centerMsg}>Add the programme's days in the Lessons tab first.</div>}
      {lessons && lessons.length > 0 && view === "mark" && <MarkDay programmeId={selected} lessons={lessons} />}
      {lessons && lessons.length > 0 && view === "report" && <Report programmeId={selected} lessons={lessons} />}
    </div>
  );
}
