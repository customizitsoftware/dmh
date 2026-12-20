import React, { useEffect, useMemo, useState } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Spinner } from "../../components/Spinner";
import { rest, rpc } from "../../helpers/supabaseAuth";
import { getActiveProgramme } from "../../helpers/academic";
import type { Programme } from "../../helpers/academic";
import styles from "../../components/Dashboard.module.css";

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
  user_id: string | null;
  programmes?: { title: string } | null;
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

export default function ApplicationsPanel() {
  const [apps, setApps] = useState<App[] | null>(null);
  const [programme, setProgramme] = useState<Programme | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([rest<App[]>(`/applications?select=*,programmes(title)&order=created_at.desc`), getActiveProgramme()])
      .then(([rows, active]) => {
        if (cancelled) return;
        setApps(rows);
        setProgramme(active);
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
    (apps ?? []).forEach((x) => {
      c.all += 1;
      c[x.status] += 1;
    });
    return c;
  }, [apps]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (apps ?? []).filter(
      (x) =>
        (filter === "all" || x.status === filter) &&
        (!q || x.full_name.toLowerCase().includes(q) || x.email.toLowerCase().includes(q) || x.whatsapp_number.includes(q)),
    );
  }, [apps, filter, search]);

  const setStatus = async (id: string, status: Status) => {
    setBusyId(id);
    setError(null);
    setMsg(null);
    try {
      await rest(`/applications?id=eq.${id}`, {
        method: "PATCH",
        body: { status, reviewed_at: new Date().toISOString() },
        prefer: "return=minimal",
      });
      setApps((prev) => (prev ?? []).map((x) => (x.id === id ? { ...x, status } : x)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update the application.");
    } finally {
      setBusyId(null);
    }
  };

  const approve = async (app: App, enrol: boolean) => {
    setBusyId(app.id);
    setError(null);
    setMsg(null);
    try {
      await rpc("approve_application", { p_application: app.id, p_programme: enrol && programme ? programme.id : null });
      setApps((prev) => (prev ?? []).map((x) => (x.id === app.id ? { ...x, status: "approved" } : x)));
      setMsg(enrol && programme ? `${app.full_name} approved and enrolled in ${programme.title}.` : `${app.full_name} approved.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't approve the application.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className={styles.list}>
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

      <div className={styles.filters}>
        {(["all", "pending", "approved", "rejected"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "primary" : "outline"} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : f[0].toUpperCase() + f.slice(1)} ({counts[f]})
          </Button>
        ))}
      </div>
      <Input placeholder="Search by name, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search applications" />

      {error && <p className={styles.error}>{error}</p>}
      {msg && <p className={styles.success}>{msg}</p>}
      {!apps && !error && (
        <div className={styles.centerMsg}>
          <Spinner size="lg" />
        </div>
      )}
      {apps && visible.length === 0 && <div className={styles.centerMsg}>{apps.length === 0 ? "No applications yet." : "No applications match."}</div>}

      {visible.map((x) => (
        <details key={x.id} className={styles.appCard}>
          <summary className={styles.appSummary}>
            <div>
              <div className={styles.appName}>{x.full_name}</div>
              <div className={styles.appMeta}>
                {x.email} · {x.whatsapp_number} · {new Date(x.created_at).toLocaleDateString()}
                {x.programmes?.title ? ` · ${x.programmes.title}` : ""}
              </div>
            </div>
            <span className={badgeClass(x.status)}>{x.status}</span>
          </summary>
          <div className={styles.appBody}>
            <div className={styles.row}>
              {programme && x.user_id && (
                <Button size="sm" disabled={busyId === x.id} onClick={() => void approve(x, true)}>
                  Approve and enrol
                </Button>
              )}
              <Button
                size="sm"
                variant={programme && x.user_id ? "outline" : "primary"}
                disabled={busyId === x.id || x.status === "approved"}
                onClick={() => void approve(x, false)}
              >
                Approve only
              </Button>
              <Button size="sm" variant="outline" disabled={busyId === x.id || x.status === "rejected"} onClick={() => void setStatus(x.id, "rejected")}>
                Reject
              </Button>
              <Button size="sm" variant="ghost" disabled={busyId === x.id || x.status === "pending"} onClick={() => void setStatus(x.id, "pending")}>
                Mark pending
              </Button>
            </div>
            {!programme && <p className={styles.appMeta}>Activate a programme to enrol approved applicants in one step.</p>}
            {SECTIONS.map((s) => (
              <div key={s.title} className={styles.section}>
                <h4>{s.title}</h4>
                {s.fields.map(([label, key]) => (
                  <p key={key} className={styles.qa}>
                    <strong>{label}</strong>
                    {show(x[key])}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
