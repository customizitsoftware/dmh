import React from "react";
import { Link } from "react-router";
import { Button } from "../components/Button";
import styles from "./About.module.css";

const PILLARS = [
  {
    title: "Spiritual Development",
    text: "Building individuals with a strong foundation in Christ through biblical teaching, prayer, spiritual disciplines, mentorship, and character development.",
  },
  {
    title: "Purpose Discovery and Fulfilment",
    text: "Helping individuals understand who they are, discover their God-given purpose, identify their strengths and gifts, and gain clarity about their life's direction.",
  },
  {
    title: "Leadership Development",
    text: "Developing individuals into responsible, confident, disciplined, and effective leaders who can lead themselves, serve others, manage responsibilities, and influence their environments positively.",
  },
  {
    title: "Personal Development and Goal Achievement",
    text: "Equipping individuals to set clear life goals, create practical action plans, develop productive habits, manage their time effectively, measure their progress, and turn their aspirations into measurable achievements.",
  },
];

export default function AboutPage() {
  return (
    <>
      <title>About DMH | Discipleship and Mentorship Hub</title>
      <meta
        name="description"
        content="Our mission, vision, four pillars of development and philosophy: building spiritually, discovering purpose, developing leaders and achieving goals."
      />

      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}>About DMH</p>
          <h1 className={styles.heroTitle}>Discipleship and Mentorship Hub</h1>
          <p className={styles.heroText}>
            Building spiritually. Discovering purpose. Developing leaders. Achieving goals.
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <div className={`${styles.container} ${styles.twoCol}`}>
          <article className={styles.statement}>
            <h2 className={styles.h2}>Our Mission</h2>
            <p>
              To raise spiritually grounded, purpose-driven, and effective individuals by providing intentional
              discipleship, mentorship, leadership development, and practical personal development systems.
            </p>
            <p>
              We are committed to helping individuals grow in their relationship with God, discover and fulfil
              their purpose, develop their leadership capacity, and acquire the discipline, skills, and structure
              required to set meaningful goals and achieve them.
            </p>
          </article>
          <article className={styles.statement}>
            <h2 className={styles.h2}>Our Vision</h2>
            <p>
              To raise a generation of spiritually mature, purpose-conscious, disciplined, and influential
              individuals who are equipped to fulfil their God-given assignments, lead effectively, and make
              lasting impact in their world.
            </p>
          </article>
        </div>
      </section>

      <section className={`${styles.section} ${styles.tinted}`}>
        <div className={styles.container}>
          <h2 className={styles.h2}>Our Four Pillars of Development</h2>
          <ol className={styles.pillars}>
            {PILLARS.map((p, i) => (
              <li key={p.title} className={styles.pillar}>
                <span className={styles.pillarNumber}>{i + 1}</span>
                <h3 className={styles.pillarTitle}>{p.title}</h3>
                <p className={styles.pillarText}>{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.section}>
        <div className={`${styles.container} ${styles.narrow}`}>
          <h2 className={styles.h2}>Our Philosophy</h2>
          <div className={styles.prose}>
            <p>We believe that spiritual growth should produce transformation in every area of life.</p>
            <p>
              A person's relationship with God should influence how they think, make decisions, lead, manage their
              responsibilities, pursue their purpose, and contribute to society.
            </p>
            <p>
              Our approach is therefore holistic: we build the spirit, clarify purpose, develop leadership
              capacity, and equip individuals to translate their potential into meaningful results.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.banner}>
        <div className={styles.bannerInner}>
          <p className={styles.bannerLine}>
            DMH — Building spiritually. Discovering purpose. Developing leaders. Achieving goals.
          </p>
          <Button asChild size="lg" className={styles.gold}>
            <Link to="/apply">Apply for Mentorship</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
