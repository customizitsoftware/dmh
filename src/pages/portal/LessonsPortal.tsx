import React, { useCallback, useEffect, useState } from "react";
import { Button } from "../../components/Button";
import { Progress } from "../../components/Progress";
import { Spinner } from "../../components/Spinner";
import { rest, useAuth } from "../../helpers/supabaseAuth";
import type { Lesson } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";
import a from "../../components/Academic.module.css";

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
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [ls, cs] = await Promise.all([
        rest<Lesson[]>(`/lessons?select=*&programme_id=eq.${programmeId}&order=day_number.asc`),
        rest<{ lesson_id: string }[]>(`/lesson_completions?select=lesson_id&user_id=eq.${uid}`),
      ]);
      setLessons(ls);
      setDone(new Set(cs.map((c) => c.lesson_id)));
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

  if (!lessons) return <div className={styles.centerMsg}>{error ? <p className={styles.error}>{error}</p> : <Spinner size="lg" />}</div>;
  if (lessons.length === 0) return <div className={styles.centerMsg}>Lessons will appear here once they are published.</div>;

  const pct = Math.round((lessons.filter((l) => done.has(l.id)).length / lessons.length) * 100);

  return (
    <div className={styles.list}>
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Your progress</h2>
        <Progress value={pct} />
        <p className={styles.muted}>
          {done.size} of {lessons.length} lessons completed ({pct}%)
        </p>
      </div>
      {error && <p className={styles.error}>{error}</p>}
      {lessons.map((l) => {
        const isOpen = openId === l.id;
        const isDone = done.has(l.id);
        return (
          <div key={l.id} className={styles.card}>
            <div className={styles.spread}>
              <h3 className={styles.cardTitle}>
                Day {l.day_number}: {l.title}
              </h3>
              <span className={`${styles.badge} ${isDone ? styles.badgeApproved : styles.badgePending}`}>{isDone ? "Done" : "To do"}</span>
            </div>
            {l.intro && !isOpen && <p className={styles.muted}>{l.intro}</p>}
            {isOpen && (
              <div className={styles.list}>
                <Block title="Introduction" text={l.intro} />
                <Block title="Teaching" text={l.content} />
                <Block title="Scriptures" text={l.scriptures} />
                <Block title="Key takeaways" text={l.key_takeaways} />
                <Block title="Reflection questions" text={l.reflection_questions} />
                <Block title="Practical assignment" text={l.practical_assignment} />
                {l.video_url && (
                  <p>
                    <a href={l.video_url} target="_blank" rel="noreferrer">
                      Watch the video
                    </a>
                  </p>
                )}
              </div>
            )}
            <div className={styles.row}>
              <Button size="sm" variant="outline" onClick={() => setOpenId(isOpen ? null : l.id)}>
                {isOpen ? "Close lesson" : "Open lesson"}
              </Button>
              <Button size="sm" variant={isDone ? "ghost" : "primary"} disabled={busy} onClick={() => void toggle(l)}>
                {isDone ? "Mark as not done" : "Mark as completed"}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
