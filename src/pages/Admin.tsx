import React, { useState } from "react";
import { Button } from "../components/Button";
import { RequireAuth } from "../components/RequireAuth";
import { signOut, useAuth } from "../helpers/supabaseAuth";
import ApplicationsPanel from "./admin/ApplicationsPanel";
import ProgrammesPanel from "./admin/ProgrammesPanel";
import LessonsPanel from "./admin/LessonsPanel";
import StudentsPanel from "./admin/StudentsPanel";
import AssessmentsPanel from "./admin/AssessmentsPanel";
import ExamsPanel from "./admin/ExamsPanel";
import AnnouncementsPanel from "./admin/AnnouncementsPanel";
import AttendancePanel from "./admin/AttendancePanel";
import styles from "../components/Dashboard.module.css";
import a from "../components/Academic.module.css";

const TABS = [
  { id: "applications", label: "Applications" },
  { id: "programme", label: "Programme" },
  { id: "lessons", label: "Lessons" },
  { id: "students", label: "People" },
  { id: "attendance", label: "Attendance" },
  { id: "assignments", label: "Assignments" },
  { id: "exams", label: "Exams" },
  { id: "announcements", label: "Announcements" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function AdminInner() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<TabId>("applications");

  return (
    <section className={styles.page}>
      <title>Admin | DMH – Discipleship and Mentorship Hub</title>
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <h1 className={styles.title}>Admin dashboard</h1>
            <p className={styles.sub}>
              Signed in as {profile?.full_name || profile?.email} ({profile?.role === "super_admin" ? "Super Admin" : "Admin"})
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void signOut()}>
            Log out
          </Button>
        </div>

        <div className={a.tabs} role="tablist">
          {TABS.map((t) => (
            <Button key={t.id} size="sm" variant={tab === t.id ? "primary" : "outline"} onClick={() => setTab(t.id)} role="tab" aria-selected={tab === t.id}>
              {t.label}
            </Button>
          ))}
        </div>

        {tab === "applications" && <ApplicationsPanel />}
        {tab === "programme" && <ProgrammesPanel />}
        {tab === "lessons" && <LessonsPanel />}
        {tab === "students" && <StudentsPanel />}
        {tab === "attendance" && <AttendancePanel />}
        {tab === "assignments" && <AssessmentsPanel />}
        {tab === "exams" && <ExamsPanel />}
        {tab === "announcements" && <AnnouncementsPanel />}
      </div>
    </section>
  );
}

export default function AdminPage() {
  return (
    <RequireAuth roles={["super_admin", "admin"]}>
      <AdminInner />
    </RequireAuth>
  );
}
