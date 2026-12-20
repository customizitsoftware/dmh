import React, { useEffect, useState } from "react";
import { Button } from "../components/Button";
import { Spinner } from "../components/Spinner";
import { RequireAuth } from "../components/RequireAuth";
import { rest, signOut, useAuth } from "../helpers/supabaseAuth";
import OverviewPanel from "./portal/OverviewPanel";
import LessonsPortal from "./portal/LessonsPortal";
import AssignmentsPortal from "./portal/AssignmentsPortal";
import ExamsPortal from "./portal/ExamsPortal";
import ResultsPortal from "./portal/ResultsPortal";
import styles from "../components/Dashboard.module.css";
import a from "../components/Academic.module.css";

type Enrollment = {
  programme_id: string;
  programmes: { id: string; title: string } | null;
};

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "lessons", label: "Lessons" },
  { id: "assignments", label: "Assignments" },
  { id: "exams", label: "Exams" },
  { id: "results", label: "Results" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function PortalInner() {
  const { profile, session } = useAuth();
  const [tab, setTab] = useState<TabId>("overview");
  const [programmeId, setProgrammeId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    rest<Enrollment[]>(`/enrollments?select=programme_id,programmes(id,title)&user_id=eq.${session.user.id}&status=eq.active`)
      .then((rows) => {
        if (!cancelled) setProgrammeId(rows.find((r) => r.programmes)?.programme_id ?? null);
      })
      .catch(() => {
        if (!cancelled) setProgrammeId(null);
      });
    return () => {
      cancelled = true;
    };
  }, [session]);

  const firstName = (profile?.full_name ?? "").trim().split(/\s+/)[0] || "there";
  const enrolled = typeof programmeId === "string";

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

        {programmeId === undefined && (
          <div className={styles.centerMsg}>
            <Spinner size="lg" />
          </div>
        )}

        {programmeId !== undefined && (
          <>
            {enrolled && (
              <div className={a.tabs} role="tablist">
                {TABS.map((t) => (
                  <Button key={t.id} size="sm" variant={tab === t.id ? "primary" : "outline"} onClick={() => setTab(t.id)} role="tab" aria-selected={tab === t.id}>
                    {t.label}
                  </Button>
                ))}
              </div>
            )}
            {(!enrolled || tab === "overview") && <OverviewPanel />}
            {enrolled && tab === "lessons" && <LessonsPortal programmeId={programmeId} />}
            {enrolled && tab === "assignments" && <AssignmentsPortal programmeId={programmeId} />}
            {enrolled && tab === "exams" && <ExamsPortal programmeId={programmeId} />}
            {enrolled && tab === "results" && <ResultsPortal />}
          </>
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
