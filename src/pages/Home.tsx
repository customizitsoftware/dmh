import React from "react";
import { Link } from "react-router";
import { Button } from "../components/Button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/Accordion";
import styles from "./Home.module.css";

const LEARNING_AREAS = [
  { n: "01", title: "Discovering Your Purpose", text: "Understand why God created you and begin to walk in clarity." },
  { n: "02", title: "Building Your Leadership", text: "Grow in character, influence and responsible leadership." },
  { n: "03", title: "Building Your Spiritual Life", text: "Strengthen prayer, Bible study and spiritual discipline." },
  { n: "04", title: "Becoming Who God Created You to Be", text: "Walk in your identity in Christ and grow into your potential." },
  { n: "05", title: "Goal Setting and Personal Development", text: "Turn vision into practical goals and daily habits." },
];

const BENEFITS = [
  "Deeper spiritual growth",
  "Stronger leadership skills",
  "Clarity of purpose",
  "Practical goal setting",
  "Mentorship and accountability",
  "Daily lessons, scriptures and assignments",
];

const STEPS = [
  { title: "Apply", text: "Complete the short application so we can understand your journey and readiness." },
  { title: "Get approved", text: "Your application is reviewed and you are notified about your participation." },
  { title: "Learn daily", text: "Work through 30 days of teaching, scriptures, reflection and assignments." },
  { title: "Stay accountable", text: "Submit assignments, receive feedback and grow with your mentor." },
];

const FAQS = [
  { q: "What is DMH?", a: "Discipleship and Mentorship Hub (DMH) is a Christian discipleship and mentorship platform that helps people grow in Christ, discover their purpose and develop as leaders." },
  { q: "How long is the mentorship?", a: "The main programme is a focused 30-day mentorship journey, with a structured lesson, reflection questions and practical assignment for each day." },
  { q: "Who can apply?", a: "Anyone who desires to grow spiritually and is willing to learn, receive godly guidance and correction, and remain accountable throughout the 30 days." },
  { q: "Are places limited?", a: "Yes. DMH can only accommodate a limited number of participants, so we encourage you to apply early." },
  { q: "What happens after I apply?", a: "Your application is reviewed. If you are approved you will be contacted about your participation and given access to your personal dashboard and lessons." },
];

export default function HomePage() {
  return (
    <>
      <title>DMH – Discipleship and Mentorship Hub | 30-Day Mentorship</title>
      <meta
        name="description"
        content="A focused 30-day Christian mentorship programme to grow in your spiritual life, develop leadership, discover your purpose and set meaningful goals."
      />

      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}>30 Days of Intensive Mentorship</p>
          <h1 className={styles.heroTitle}>
            Grow in Christ.
            <br />
            Discover Your Purpose.
            <br />
            <span className={styles.heroGold}>Fulfil God's Plan.</span>
          </h1>
          <p className={styles.heroText}>
            A focused 30-day programme to help you grow in your spiritual life, develop your leadership skills,
            discover your purpose and learn how to set meaningful goals for your life.
          </p>
          <div className={styles.heroActions}>
            <Button asChild size="lg" className={styles.goldButton}>
              <Link to="/apply">Apply for Mentorship</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className={styles.ghostLight}>
              <Link to="/programme">See the Programme</Link>
            </Button>
          </div>
          <p className={styles.heroNote}>Limited places available.</p>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.container}>
          <h2 className={styles.sectionTitle}>The 30-Day Mentorship Journey</h2>
          <p className={styles.sectionLead}>
            Five learning areas, taught daily, supported by mentorship and accountability.
          </p>
          <ol className={styles.areaGrid}>
            {LEARNING_AREAS.map((a) => (
              <li key={a.n} className={styles.areaCard}>
                <span className={styles.areaNumber}>{a.n}</span>
                <h3 className={styles.areaTitle}>{a.title}</h3>
                <p className={styles.areaText}>{a.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${styles.section} ${styles.tinted}`}>
        <div className={styles.container}>
          <h2 className={styles.sectionTitle}>What You'll Gain</h2>
          <ul className={styles.benefits}>
            {BENEFITS.map((b) => (
              <li key={b} className={styles.benefit}>
                {b}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.container}>
          <h2 className={styles.sectionTitle}>How It Works</h2>
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li key={s.title} className={styles.step}>
                <span className={styles.stepNumber}>{i + 1}</span>
                <div>
                  <h3 className={styles.stepTitle}>{s.title}</h3>
                  <p className={styles.stepText}>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${styles.section} ${styles.tinted}`}>
        <div className={`${styles.container} ${styles.narrow}`}>
          <h2 className={styles.sectionTitle}>Frequently Asked Questions</h2>
          <Accordion type="single" collapsible>
            {FAQS.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className={styles.cta}>
        <div className={styles.ctaInner}>
          <h2 className={styles.ctaTitle}>Ready to begin your 30 days?</h2>
          <p className={styles.ctaText}>Join the selected few and take the next step in your journey with God.</p>
          <Button asChild size="lg" className={styles.goldButton}>
            <Link to="/apply">Apply for Mentorship</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
