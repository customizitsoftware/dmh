import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Spinner } from "../../components/Spinner";
import { rest, rpc, useAuth } from "../../helpers/supabaseAuth";
import { getActiveProgramme } from "../../helpers/academic";
import type { Programme, StudentProfile } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";

type Enrol = { user_id: string; status: string };
type MentorLink = { mentor_id: string; student_id: string };

export default function StudentsPanel() {
  const { profile } = useAuth();
  const isSuper = profile?.role === "super_admin";
  const [people, setPeople] = useState<StudentProfile[] | null>(null);
  const [programme, setProgramme] = useState<Programme | null>(null);
  const [enrols, setEnrols] = useState<Enrol[]>([]);
  const [links, setLinks] = useState<MentorLink[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [rows, active, mentorRows] = await Promise.all([
        rest<StudentProfile[]>(`/profiles?select=id,full_name,email,phone,role,status&order=full_name.asc`),
        getActiveProgramme(),
        rest<MentorLink[]>(`/mentor_assignments?select=mentor_id,student_id`),
      ]);
      setPeople(rows);
      setProgramme(active);
      setLinks(mentorRows);
      if (active) setEnrols(await rest<Enrol[]>(`/enrollments?select=user_id,status&programme_id=eq.${active.id}`));
      else setEnrols([]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load people.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const mentors = useMemo(() => (people ?? []).filter((p) => p.role === "mentor"), [people]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (people ?? []).filter(
      (p) => !q || p.full_name.toLowerCase().includes(q) || (p.email ?? "").toLowerCase().includes(q),
    );
  }, [people, search]);

  const run = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const enrol = (id: string) =>
    run(id, () =>
      rest(`/enrollments?on_conflict=user_id,programme_id`, {
        method: "POST",
        body: { user_id: id, programme_id: programme?.id, status: "active" },
        prefer: "resolution=merge-duplicates,return=minimal",
      }),
    );

  const setEnrolStatus = (id: string, status: string) =>
    run(id, () =>
      rest(`/enrollments?user_id=eq.${id}&programme_id=eq.${programme?.id}`, {
        method: "PATCH",
        body: { status },
        prefer: "return=minimal",
      }),
    );

  const setMentor = (studentId: string, mentorId: string) =>
    run(studentId, async () => {
      await rest(`/mentor_assignments?student_id=eq.${studentId}`, { method: "DELETE", prefer: "return=minimal" });
      if (mentorId) {
        await rest(`/mentor_assignments`, {
          method: "POST",
          body: { mentor_id: mentorId, student_id: studentId },
          prefer: "return=minimal",
        });
      }
    });

  return (
    <div className={styles.list}>
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>People</h2>
        <p className={styles.muted}>
          {programme
            ? `Active programme: ${programme.title}. Enrol students so they can see its lessons, assignments and exams.`
            : "No programme is active yet. Activate one in the Programme tab, then enrol students here."}
        </p>
        <Input placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search people" />
      </div>
      {error && <p className={styles.error}>{error}</p>}
      {!people && !error && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {visible.map((p) => {
        const en = enrols.find((x) => x.user_id === p.id);
        const mentorId = links.find((l) => l.student_id === p.id)?.mentor_id ?? "";
        const busy = busyId === p.id;
        return (
          <div key={p.id} className={styles.card}>
            <div className={styles.spread}>
              <div>
                <div className={styles.appName}>{p.full_name || "(no name)"}</div>
                <div className={styles.appMeta}>
                  {p.email} {p.phone ? `· ${p.phone}` : ""}
                </div>
              </div>
              <div className={styles.row}>
                <span className={`${styles.badge} ${styles.badgePending}`}>{p.role.replace("_", " ")}</span>
                {p.status === "suspended" && <span className={`${styles.badge} ${styles.badgeRejected}`}>suspended</span>}
              </div>
            </div>

            {p.role === "student" && programme && (
              <div className={styles.row}>
                {en && en.status === "active" ? (
                  <>
                    <span className={`${styles.badge} ${styles.badgeApproved}`}>Enrolled</span>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => void setEnrolStatus(p.id, "withdrawn")}>
                      Withdraw
                    </Button>
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void setEnrolStatus(p.id, "completed")}>
                      Mark completed
                    </Button>
                  </>
                ) : (
                  <Button size="sm" disabled={busy} onClick={() => void enrol(p.id)}>
                    {en ? `Re-enrol (${en.status})` : "Enrol in programme"}
                  </Button>
                )}
              </div>
            )}

            {p.role === "student" && (
              <label className={styles.appMeta}>
                Mentor
                <select
                  className="ui-select"
                  value={mentorId}
                  disabled={busy}
                  onChange={(e) => void setMentor(p.id, e.target.value)}
                  aria-label={`Mentor for ${p.full_name}`}
                >
                  <option value="">No mentor assigned</option>
                  {mentors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name || m.email}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {p.id !== profile?.id && (
              <div className={styles.row}>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => void run(p.id, () => rpc("admin_set_status", { p_user: p.id, p_status: p.status === "active" ? "suspended" : "active" }))}
                >
                  {p.status === "active" ? "Suspend account" : "Reactivate account"}
                </Button>
                {isSuper && (
                  <select
                    className="ui-select"
                    style={{ maxWidth: "11rem" }}
                    value={p.role}
                    disabled={busy}
                    onChange={(e) => void run(p.id, () => rpc("admin_set_role", { p_user: p.id, p_role: e.target.value }))}
                    aria-label={`Role for ${p.full_name}`}
                  >
                    <option value="student">Student</option>
                    <option value="mentor">Mentor</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super admin</option>
                  </select>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
