import React from "react";
import styles from "./AuthCard.module.css";

export const AuthCard = ({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) => (
  <section className={styles.page}>
    <div className={styles.card}>
      <h1 className={styles.title}>{title}</h1>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      {children}
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  </section>
);

export const Field = ({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) => (
  <div className={styles.field}>
    <label htmlFor={htmlFor} className={styles.label}>
      {label}
    </label>
    {children}
    {error && (
      <p className={styles.error} role="alert">
        {error}
      </p>
    )}
  </div>
);

export const FormBanner = ({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) => (
  <p className={kind === "error" ? styles.bannerError : styles.bannerSuccess} role={kind === "error" ? "alert" : "status"}>
    {children}
  </p>
);
