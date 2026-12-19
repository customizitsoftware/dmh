import React, { useEffect, useMemo, useState } from "react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Spinner } from "../components/Spinner";
import { RequireAuth } from "../components/RequireAuth";
import { rest, signOut, useAuth } from "../helpers/supabaseAuth";
import styles from "../components/Dashboard.module.css";

type Status = "pending" | "approved" | "rejected";
type App = {
  id: string;
  created_at: string;
  status: Status;
  full_name: string;
  email: string;
  whatsapp_number: string;
  gender: string;
  age: number | null;
  city_state: string | null;
  [key: string]: unknown;
};

const SECTIONS: { title: string; fields: [string, string][] }[] = [
  {
    title: "Personal information",
    fields: [
      ["Phone (WhatsApp)", "whatsapp_number"],
      ["Email", "email"],
      ["Gender", "gender"],
      ["Age", "age"],
      ["Location", "city_state"],
      ["Occupation", "occupation"],
      ["Occupation (other)", "occupation_other"],
    ],
  },
  {
    title: "Spiritual life",
    fields: [
      ["Relationship with God", "relationship_with_god"],
      ["Prayer consistency", "prayer_consistency"],
      ["Bible study", "bible_study_frequency"],
      ["Areas to improve", "spiritual_improvement_areas"],
      ["Other area", "spiritual_improvement_other"],
    ],
  },
  {
    title: "Mentorship and accountability",
    fields: [
      ["Has a mentor", "has_mentor"],
      ["Mentor name", "mentor_name"],
      ["Mentor relationship", "mentor_relationship"],
      ["Willing to submit to mentorship", "willing_to_submit"],
      ["Willing to be accountable", "willing_accountable"],
      ["Previous programme", "previous_programme"],
      ["Previous programme details", "previous_programme_details"],
    ],
  },
  {
    title: "Purpose and leadership",
    fields: [
      ["Purpose clarity", "purpose_clarity"],
      ["Challenges", "purpose_challenges"],
      ["In a leadership position", "in_leadership"],
      ["Leadership areas", "leadership_areas"],
    ],
  },
  {
    title: "Expectations and growth",
    fields: [
      ["Wants to learn", "want_to_learn"],
      ["Most interested in", "interest_areas"],
      ["Area to be transformed", "major_transformation"],
      ["Expectations", "expectations"],
      ["Struggles to overcome", "personal_struggles"],
    ],
  },
  {
    title: "Commitment",
    fields: [
      ["Ready for full 30 days", "ready_for_full_programme"],
      ["Willing to do assignments", "willing_assignments"],
      ["Daily time", "daily_time_commitment"],
      ["Respects confidentiality", "willing_confidentiality"],
      ["Why ready", "why_ready"],
    ],
  },
];

function show(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "—";
  return String(v);
}

const badgeClass = (s: Status) =>
  `${styles.badge} ${s === "approved" ? styles.badgeApproved : s === "rejected" ? styles.badgeRejected : styles.badgePending}`;

function AdminInner() {
  const { profile } = useAuth();
  const [apps, setApps] = useState<App[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    rest<App[]>(`/applications?select=*&order=created_at.desc`)
      .then((rows) => {
        if (!cancelled) setApps(rows);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load applications.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    const c = { all: 0, pending: 0, approved: 0, rejected: 0 };
    (apps ?? []).forEach((a) => {
      c.all += 1;
      c[a.status] += 1;
    });
    return c;
  }, [apps]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (apps ?? []).filter(
      (a) =>
        (filter === "all" || a.status === filter) &&
        (!q || a.full_name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.whatsapp_number.includes(q)),
    );
  }, [apps, filter, search]);

  const setStatus = async (id: string, status: Status) => {
    setBusyId(id);
    setError(null);
    try {
      await rest(`/applications?id=eq.${id}`, {
        method: "PATCH",
        body: { status, reviewed_at: new Date().toISOString() },
        prefer: "return=minimal",
      });
      setApps((prev) => (prev ?? []).map((a) => (a.id === id ? { ...a, status } : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update the application.");
    } finally {
      setBusyId(null);
    }
  };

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

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statNumber}>{counts.all}</span>
            <span className={styles.statLabel}>Applications</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNumber}>{counts.pending}</span>
            <span className={styles.statLabel}>Pending</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNumber}>{counts.approved}</span>
            <span className={styles.statLabel}>Approved</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNumber}>{counts.rejected}</span>
            <span className={styles.statLabel}>Rejected</span>
          </div>
        </div>

        <h2 className={styles.cardTitle}>Applications</h2>
        <div className={styles.filters}>
          {(["all", "pending", "approved", "rejected"] as const).map((f) => (
            <Button key={f} size="sm" variant={filter === f ? "primary" : "outline"} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : f[0].toUpperCase() + f.slice(1)} ({counts[f]})
            </Button>
          ))}
        </div>
        <Input
          placeholder="Search by name, email or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search applications"
        />

        {error && <p className={styles.error}>{error}</p>}
        {!apps && !error && (
          <div className={styles.centerMsg}>
            <Spinner size="lg" />
          </div>
        )}
        {apps && visible.length === 0 && (
          <div className={styles.centerMsg}>{apps.length === 0 ? "No applications yet." : "No applications match."}</div>
        )}

        <div className={styles.list}>
          {visible.map((a) => (
            <details key={a.id} className={styles.appCard}>
              <summary className={styles.appSummary}>
                <div>
                  <div className={styles.appName}>{a.full_name}</div>
                  <div className={styles.appMeta}>
                    {a.email} · {a.whatsapp_number} · {new Date(a.created_at).toLocaleDateString()}
                  </div>
                </div>
                <span className={badgeClass(a.status)}>{a.status}</span>
              </summary>
              <div className={styles.appBody}>
                <div className={styles.row}>
                  <Button size="sm" disabled={busyId === a.id || a.status === "approved"} onClick={() => void setStatus(a.id, "approved")}>
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === a.id || a.status === "rejected"}
                    onClick={() => void setStatus(a.id, "rejected")}
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === a.id || a.status === "pending"}
                    onClick={() => void setStatus(a.id, "pending")}
                  >
                    Mark pending
                  </Button>
                </div>
                {SECTIONS.map((s) => (
                  <div key={s.title} className={styles.section}>
                    <h4>{s.title}</h4>
                    {s.fields.map(([label, key]) => (
                      <p key={key} className={styles.qa}>
                        <strong>{label}</strong>
                        {show(a[key])}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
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
