import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import { ApplicationForm } from "../components/ApplicationForm";
import { Button } from "../components/Button";
import { Spinner } from "../components/Spinner";
import { reloadProfile, rpc, useAuth } from "../helpers/supabaseAuth";
import { isStaffRole, useOpenProgramme } from "../helpers/useOpenProgramme";
import dash from "../components/Dashboard.module.css";
import styles from "./Apply.module.css";

type Existing = { id: string; status: "pending" | "approved" | "rejected"; created_at: string };

const STATUS_TEXT: Record<Existing["status"], string> = {
  pending: "Your application is being reviewed. We will contact you about your participation.",
  approved: "Your application has been approved. You will be contacted about your enrolment.",
  rejected: "Your application was not successful this time. Please contact the DMH team if you have questions.",
};

function ApplyGate() {
  const auth = useAuth();
  const uid = auth.session?.user.id;
  const open = useOpenProgramme();
  const [existing, setExisting] = useState<Existing | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    rpc<Existing[]>("my_application")
      .then((rows) => {
        if (!cancelled) setExisting(rows[0] ?? null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "We couldn't check your application.");
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  if (auth.status === "loading") {
    return (
      <div className={dash.centerMsg}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (!auth.session) {
    return (
      <div className={dash.card}>
        <h2 className={dash.cardTitle}>Create an account to apply</h2>
        <p className={dash.muted}>
          To apply for the DMH mentorship you first need an account. It only takes a minute, and you will use the same
          account for your student portal if you are accepted.
        </p>
        <div className={dash.row}>
          <Button asChild>
            <Link to="/signup?next=%2Fapply">Create an account</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/login?next=%2Fapply">I already have an account</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!auth.profile) {
    return (
      <div className={dash.card}>
        <p className={dash.muted}>We couldn't load your account. Check your connection and try again.</p>
        <div>
          <Button onClick={() => void reloadProfile()}>Try again</Button>
        </div>
      </div>
    );
  }

  if (isStaffRole(auth.profile.role)) {
    return (
      <div className={dash.card}>
        <h2 className={dash.cardTitle}>Admin accounts don't apply</h2>
        <p className={dash.muted}>Applications are for students. Use the admin dashboard to manage applications and programmes.</p>
        <div>
          <Button asChild>
            <Link to="/admin">Go to admin dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (open.loading) {
    return (
      <div className={dash.centerMsg}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (!open.programme) {
    return (
      <div className={dash.card}>
        <h2 className={dash.cardTitle}>Applications are closed</h2>
        <p className={dash.muted}>
          No programme is open for applications right now. Please check back soon, or contact the DMH team to be told when the next
          programme opens.
        </p>
        <div>
          <Button asChild variant="outline">
            <Link to="/portal">Go to my portal</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (error) return <p className={dash.error}>{error}</p>;

  if (existing === undefined) {
    return (
      <div className={dash.centerMsg}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (existing) {
    return (
      <div className={dash.card}>
        <div className={dash.spread}>
          <h2 className={dash.cardTitle}>You have already applied</h2>
          <span
            className={`${dash.badge} ${
              existing.status === "approved" ? dash.badgeApproved : existing.status === "rejected" ? dash.badgeRejected : dash.badgePending
            }`}
          >
            {existing.status}
          </span>
        </div>
        <p className={dash.muted}>Submitted on {new Date(existing.created_at).toLocaleDateString()}.</p>
        <p className={dash.muted}>{STATUS_TEXT[existing.status]}</p>
        <div>
          <Button asChild variant="outline">
            <Link to="/portal">Go to my portal</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={dash.card} style={{ marginBottom: "var(--spacing-4)" }}>
        <span className={dash.appMeta}>You are applying for</span>
        <h2 className={dash.cardTitle}>{open.programme.title}</h2>
        {open.programme.description && <p className={dash.muted}>{open.programme.description}</p>}
      </div>
      <ApplicationForm
        initial={{
          fullName: auth.profile.full_name,
          whatsappNumber: auth.profile.phone ?? "",
          email: auth.profile.email ?? "",
        }}
      />
    </>
  );
}

export default function ApplyPage() {
  return (
    <>
      <title>Apply for Mentorship | DMH – Discipleship and Mentorship Hub</title>
      <meta
        name="description"
        content="Apply for the DMH 30-Day Discipleship and Mentorship Hub programme. Tell us about your spiritual journey, your expectations and your readiness."
      />
      <section className={styles.header}>
        <div className={styles.headerInner}>
          <p className={styles.eyebrow}>DMH – 30-Day Discipleship and Mentorship Hub</p>
          <h1 className={styles.title}>Application &amp; Registration</h1>
          <p className={styles.lead}>
            This is a 30-day journey designed to help you grow in Christ, discover your purpose, develop your
            leadership, build your spiritual life and fulfil God's plan for your life. This form helps us understand
            you, your spiritual journey, your expectations and your readiness for mentorship. Please answer all
            questions honestly.
          </p>
        </div>
      </section>
      <section className={styles.body}>
        <div className={styles.bodyInner}>
          <ApplyGate />
        </div>
      </section>
    </>
  );
}
