import React, { useCallback, useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { Progress } from "../../components/Progress";
import { Spinner } from "../../components/Spinner";
import { rest, rpc, useAuth } from "../../helpers/supabaseAuth";
import { attendancePoints, dayTypeLabel, fmtDateTime } from "../../helpers/academic";
import type { AttendanceStatus, Lesson } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";
import a from "../../components/Academic.module.css";

type Mine = { lesson_id: string; status: AttendanceStatus; marked_by: string | null };

function Block({ title, text }: { title: string; text: string | null }) {
  if (!text) return null;
  return (
    <div>
      <h4 className={styles.cardTitle} style={{ fontSize: "1rem", marginBottom: "0.25rem" }}>
        {title}
      </h4>
      <p className={a.pre}>{text}</p>
    </div>
  );
}

export default function LessonsPortal({ programmeId }: { programmeId: string }) {
  const { session } = useAuth();
  const uid = session?.user.id ?? "";
  const [lessons, setLessons] = useState<Lesson[] | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [mine, setMine] = useState<Mine[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [ls, cs, att] = await Promise.all([
        rest<Lesson[]>(`/lessons?select=*&programme_id=eq.${programmeId}&order=day_number.asc`),
        rest<{ lesson_id: string }[]>(`/lesson_completions?select=lesson_id&user_id=eq.${uid}`),
        rest<Mine[]>(`/attendance?select=lesson_id,status,marked_by&student_id=eq.${uid}`),
      ]);
      setLessons(ls);
      setDone(new Set(cs.map((c) => c.lesson_id)));
      setMine(att);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your lessons.");
    }
  }, [programmeId, uid]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = async (l: Lesson) => {
    setBusy(true);
    setError(null);
    try {
      if (done.has(l.id)) {
        await rest(`/lesson_completions?user_id=eq.${uid}&lesson_id=eq.${l.id}`, { method: "DELETE", prefer: "return=minimal" });
      } else {
        await rest(`/lesson_completions`, { method: "POST", body: { user_id: uid, lesson_id: l.id }, prefer: "return=minimal" });
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update your progress.");
    } finally {
      setBusy(false);
    }
  };

  /** The link opens normally; we record the join in the background. */
  const recordJoin = (l: Lesson) => {
    setNotice(null);
    rpc<string>("join_session", { p_lesson: l.id })
      .then((result) => {
        setNotice(
          result === "present"
            ? `You are marked present for Day ${l.day_number}.`
            : `You joined Day ${l.day_number} after the attendance window closed, so you are not marked present automatically.`,
        );
        return load();
      })
      .catch(() => undefined);
  };

  if (!lessons) return <div className={styles.centerMsg}>{error ? <p className={styles.error}>{error}</p> : <Spinner size="lg" />}</div>;
  if (lessons.length === 0) return <div className={styles.centerMsg}>Lessons will appear here once they are published.</div>;

  const pct = Math.round((lessons.filter((l) => done.has(l.id)).length / lessons.length) * 100);
  const required = new Set(lessons.filter((l) => l.attendance_required).map((l) => l.id));
  let present = 0;
  let absent = 0;
  mine.forEach((m) => {
    if (!required.has(m.lesson_id)) return;
    if (m.status === "present") present += 1;
    else if (m.status === "absent" && m.marked_by) absent += 1;
  });
  const att = attendancePoints(present, absent);

  let lastWeek: number | null = null;

  return (
    <div className={styles.list}>
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Your progress</h2>
        <Progress value={pct} />
        <p className={styles.muted}>
          {done.size} of {lessons.length} lessons completed ({pct}%)
        </p>
        <p className={styles.muted}>
          Attendance so far: {present} present{absent ? `, ${absent} absent` : ""} · {att.points} / 20 points
        </p>
      </div>
      {error && <p className={styles.error}>{error}</p>}
      {notice && <p className={styles.success}>{notice}</p>}
      {lessons.map((l) => {
        const isOpen = openId === l.id;
        const isDone = done.has(l.id);
        const my = mine.find((m) => m.lesson_id === l.id);
        const showWeek = l.week_number !== null && l.week_number !== lastWeek;
        if (l.week_number !== null) lastWeek = l.week_number;
        return (
          <React.Fragment key={l.id}>
            {showWeek && <h2 className={styles.cardTitle}>Week {l.week_number}</h2>}
            <div className={styles.card}>
              <div className={styles.spread}>
                <div>
                  <h3 className={styles.cardTitle}>
                    Day {l.day_number}: {l.title}
                  </h3>
                  <span className={styles.appMeta}>
                    {l.weekday ? `${l.weekday} · ` : ""}
                    {dayTypeLabel(l.day_type)}
                    {l.session_at ? ` · ${fmtDateTime(l.session_at)}` : ""}
                  </span>
                </div>
                <div className={styles.row}>
                  {my && (
                    <span
                      className={`${styles.badge} ${
                        my.status === "present" ? styles.badgeApproved : my.status === "absent" ? styles.badgeRejected : styles.badgePending
                      }`}
                    >
                      {my.status === "present" ? "Present" : my.status === "absent" ? "Absent" : "Excused"}
                    </span>
                  )}
                  <span className={`${styles.badge} ${isDone ? styles.badgeApproved : styles.badgePending}`}>{isDone ? "Done" : "To do"}</span>
                </div>
              </div>
              {l.intro && !isOpen && <p className={styles.muted}>{l.intro}</p>}
              {l.live_link && (
                <div>
                  <Button asChild size="sm">
                    <a href={l.live_link} target="_blank" rel="noopener noreferrer" onClick={() => recordJoin(l)}>
                      Join live session
                    </a>
                  </Button>
                </div>
              )}
              {isOpen && (
                <div className={styles.list}>
                  <Block title="Learning emphasis" text={l.intro} />
                  <Block title="Teaching" text={l.content} />
                  <Block title="Scripture anchors" text={l.scriptures} />
                  <Block title="Key takeaways" text={l.key_takeaways} />
                  <Block title="Reflection questions" text={l.reflection_questions} />
                  <Block title="Practical assignment" text={l.practical_assignment} />
                  {l.video_url && (
                    <p>
                      <a href={l.video_url} target="_blank" rel="noreferrer">
                        Watch the recorded video
                      </a>
                    </p>
                  )}
                </div>
              )}
              <div className={styles.row}>
                <Button size="sm" variant="outline" onClick={() => setOpenId(isOpen ? null : l.id)}>
                  {isOpen ? "Close details" : "Open details"}
                </Button>
                <Button size="sm" variant={isDone ? "ghost" : "primary"} disabled={busy} onClick={() => void toggle(l)}>
                  {isDone ? "Mark as not done" : "Mark as completed"}
                </Button>
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}
