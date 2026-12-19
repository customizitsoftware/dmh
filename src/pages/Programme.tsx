import React from "react";
import { Link } from "react-router";
import { Button } from "../components/Button";
import styles from "./Home.module.css";

const AREAS = [
  "Discovering Your Purpose",
  "Building Your Leadership",
  "Building Your Spiritual Life",
  "Becoming Who God Created You to Be",
  "Goal Setting and Personal Development",
];

const EACH_DAY = [
  "A lesson title and short introduction",
  "The main teaching",
  "Relevant Bible scriptures",
  "Key lessons and takeaways",
  "Reflection questions",
  "A practical assignment",
];

const REQUIREMENTS = [
  "Be willing to submit to godly mentorship, guidance and correction",
  "Remain accountable throughout the 30 days",
  "Complete assignments and take part in teachings and discussions",
  "Dedicate time every day to your personal growth",
  "Respect other participants and keep confidentiality within the group",
];

export default function ProgrammePage() {
  return (
    <>
      <title>The 30-Day Programme | DMH – Discipleship and Mentorship Hub</title>
      <meta
        name="description"
        content="The DMH 30-Day Mentorship Journey: five learning areas, daily lessons, assignments, mentorship and accountability."
      />

      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}>The Programme</p>
          <h1 className={styles.heroTitle}>The 30-Day Mentorship Journey</h1>
          <p className={styles.heroText}>
            A structured journey of daily lessons, assignments, mentorship and accountability to help you grow in
            your spiritual life, develop your leadership, discover your purpose and set meaningful goals.
          </p>
          <div className={styles.heroActions}>
            <Button asChild size="lg" className={styles.goldButton}>
              <Link to="/apply">Apply for Mentorship</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.container}>
          <h2 className={styles.sectionTitle}>Five Learning Areas</h2>
          <ol className={styles.benefits}>
            {AREAS.map((a) => (
              <li key={a} className={styles.benefit}>
                {a}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${styles.section} ${styles.tinted}`}>
        <div className={styles.container}>
          <h2 className={styles.sectionTitle}>What You Receive Each Day</h2>
          <ul className={styles.benefits}>
            {EACH_DAY.map((a) => (
              <li key={a} className={styles.benefit}>
                {a}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.section}>
        <div className={`${styles.container} ${styles.narrow}`}>
          <h2 className={styles.sectionTitle}>Participation Requirements</h2>
          <ul style={{ lineHeight: 1.8, paddingLeft: "1.2rem", margin: "var(--spacing-6) 0 0" }}>
            {REQUIREMENTS.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.cta}>
        <div className={styles.ctaInner}>
          <h2 className={styles.ctaTitle}>Ready to begin your 30 days?</h2>
          <p className={styles.ctaText}>Places are limited. Create an account and apply today.</p>
          <Button asChild size="lg" className={styles.goldButton}>
            <Link to="/apply">Apply for Mentorship</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
