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

const FOUNDER_PARAGRAPHS = [
  "Felix Blessing Oluwaseun is an entrepreneur, visionary, and passionate advocate for spiritual growth, purpose discovery, and leadership development among the younger generation.",
  "He is deeply passionate about seeing teenagers, young adults, and young people discover who they are, understand their God-given purpose, and become everything God has called them to be.",
  "Driven by a genuine love for God and a desire to see lives transformed, Felix believes that every individual has a unique purpose and potential that must be discovered, developed, and expressed. He is particularly committed to helping young people build a strong spiritual foundation, gain clarity about their life’s direction, develop leadership capacity, and acquire the discipline and practical skills needed to achieve meaningful goals.",
  "He believes that raising the next generation requires more than inspiration. It requires intentional discipleship, meaningful mentorship, character development, practical guidance, and an environment that encourages continuous growth.",
  "Beyond his passion for ministry and personal development, Felix is also the Founder and Chief Executive Officer of DBlessed Laundry and Services Limited, an entrepreneurial venture through which he demonstrates his interest in building businesses, creating opportunities, and developing practical solutions.",
  "His passion for entrepreneurship, leadership, personal development, and spiritual growth reflects his broader conviction that people should not only discover their potential but also be equipped to make meaningful contributions to their world.",
  "Through Discipleship & Mentorship Hub (DMH), Felix seeks to build a platform that goes beyond conventional discipleship by integrating spiritual development, purpose discovery, leadership development, and personal goal achievement.",
  "His desire is to see a generation that genuinely knows God, understands their purpose, develops their abilities, leads with integrity, and lives intentionally.",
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

      <section className={`${styles.section} ${styles.tinted}`}>
        <div className={styles.container}>
          <h2 className={styles.h2}>About the Founder</h2>
          <div className={styles.founder}>
            <figure className={styles.founderFigure}>
              <img
                src="/founder.jpg"
                alt="Felix Blessing Oluwaseun, Founder of Discipleship & Mentorship Hub"
                className={styles.founderPhoto}
                loading="lazy"
              />
              <figcaption className={styles.founderCaption}>
                <span className={styles.founderName}>Felix Blessing Oluwaseun</span>
                <span className={styles.founderRole}>Founder, Discipleship &amp; Mentorship Hub (DMH)</span>
              </figcaption>
            </figure>
            <div className={styles.prose}>
              {FOUNDER_PARAGRAPHS.map((t) => (
                <p key={t.slice(0, 24)}>{t}</p>
              ))}
              <blockquote className={styles.founderQuote}>
                His conviction is simple: <strong>No one is meant to be small.</strong>
              </blockquote>
            </div>
          </div>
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
