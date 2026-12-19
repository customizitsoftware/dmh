import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Progress } from "../components/Progress";
import { Spinner } from "../components/Spinner";
import { RequireAuth } from "../components/RequireAuth";
import { rest, signOut, updateOwnProfile, useAuth } from "../helpers/supabaseAuth";
import styles from "../components/Dashboard.module.css";

type Enrollment = {
  programme_id: string;
  status: string;
  programmes: { id: string; title: string; description: string | null } | null;
};
type Announcement = { id: string; title: string; body: string; created_at: string };
type LessonRow = { id: string; programme_id: string };

type PortalData = {
  enrollments: Enrollment[];
  lessons: LessonRow[];
  completedIds: Set<string>;
  announcements: Announcement[];
};

function PortalInner() {
  const { profile, session } = useAuth();
  const [data, setData] = useState<PortalData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    (async () => {
      try {
        const uid = session.user.id;
        const enrollments = await rest<Enrollment[]>(
          `/enrollments?select=programme_id,status,programmes(id,title,description)&user_id=eq.${uid}&status=eq.active`,
        );
        const ids = enrollments.map((e) => e.programme_id);
        const [lessons, completions, announcements] = await Promise.all([
          ids.length
            ? rest<LessonRow[]>(`/lessons?select=id,programme_id&programme_id=in.(${ids.join(",")})`)
            : Promise.resolve([] as LessonRow[]),
          rest<{ lesson_id: string }[]>(`/lesson_completions?select=lesson_id&user_id=eq.${uid}`),
          rest<Announcement[]>(`/announcements?select=id,title,body,created_at&order=created_at.desc&limit=5`),
        ]);
        if (!cancelled) {
          setData({
            enrollments,
            lessons,
            completedIds: new Set(completions.map((c) => c.lesson_id)),
            announcements,
          });
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "We couldn't load your portal.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setSaveMsg({ ok: false, text: "Please enter your full name." });
      return;
    }
    setSaving(true);
    setSaveMsg(null);
    try {
      await updateOwnProfile(name, phone);
      setSaveMsg({ ok: true, text: "Profile updated." });
    } catch (err) {
      setSaveMsg({ ok: false, text: err instanceof Error ? err.message : "Couldn't save your profile." });
    } finally {
      setSaving(false);
    }
  };

  const firstName = (profile?.full_name ?? "").trim().split(/\s+/)[0] || "there";

  return (
    <section className={styles.page}>
      <title>My Portal | DMH – Discipleship and Mentorship Hub</title>
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <h1 className={styles.title}>Welcome, {firstName}</h1>
            <p className={styles.sub}>Your DMH student portal</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void signOut()}>
            Log out
          </Button>
        </div>

        {error && <p className={styles.error}>{error}</p>}
        {!data && !error && (
          <div className={styles.centerMsg}>
            <Spinner size="lg" />
          </div>
        )}

        {data && (
          <div className={styles.grid}>
            <div className={styles.list}>
              <h2 className={styles.cardTitle}>My programmes</h2>
              {data.enrollments.length === 0 ? (
                <div className={styles.card}>
                  <p className={styles.muted}>
                    Your account is ready, but you are not enrolled in a programme yet. Once your application is
                    approved and the DMH team enrols you, your lessons, assessments and exams will appear here.
                  </p>
                  <div>
                    <Button asChild size="sm">
                      <Link to="/apply">Apply for Mentorship</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                data.enrollments.map((en) => {
                  const lessons = data.lessons.filter((l) => l.programme_id === en.programme_id);
                  const done = lessons.filter((l) => data.completedIds.has(l.id)).length;
                  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
                  return (
                    <div key={en.programme_id} className={styles.card}>
                      <div className={styles.spread}>
                        <h3 className={styles.cardTitle}>{en.programmes?.title ?? "Your programme"}</h3>
                        <span className={`${styles.badge} ${styles.badgeApproved}`}>Enrolled</span>
                      </div>
                      {en.programmes?.description && <p className={styles.muted}>{en.programmes.description}</p>}
                      <Progress value={pct} />
                      <p className={styles.muted}>
                        {lessons.length === 0
                          ? "Lessons will appear here once they are published."
                          : `${done} of ${lessons.length} lessons completed (${pct}%)`}
                      </p>
                    </div>
                  );
                })
              )}

              <h2 className={styles.cardTitle}>Announcements</h2>
              {data.announcements.length === 0 ? (
                <div className={styles.card}>
                  <p className={styles.muted}>No announcements yet.</p>
                </div>
              ) : (
                data.announcements.map((a) => (
                  <div key={a.id} className={styles.card}>
                    <h3 className={styles.cardTitle}>{a.title}</h3>
                    <p className={styles.muted}>{a.body}</p>
                    <span className={styles.appMeta}>{new Date(a.created_at).toLocaleDateString()}</span>
                  </div>
                ))
              )}
            </div>

            <form className={styles.card} onSubmit={saveProfile} noValidate>
              <h2 className={styles.cardTitle}>My profile</h2>
              <label htmlFor="pf-name" className={styles.appMeta}>
                Full name
              </label>
              <Input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} />
              <label htmlFor="pf-phone" className={styles.appMeta}>
                WhatsApp number
              </label>
              <Input id="pf-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <label htmlFor="pf-email" className={styles.appMeta}>
                Email (cannot be changed here)
              </label>
              <Input id="pf-email" value={profile?.email ?? ""} disabled readOnly />
              {saveMsg && <p className={saveMsg.ok ? styles.success : styles.error}>{saveMsg.text}</p>}
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save profile"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}

export default function PortalPage() {
  return (
    <RequireAuth roles={["student", "mentor"]}>
      <PortalInner />
    </RequireAuth>
  );
}
