import React from "react";
import a from "./Academic.module.css";

export const Field = ({ label, full, hint, children }: { label: string; full?: boolean; hint?: string; children: React.ReactNode }) => (
  <label className={[a.field, full ? a.full : ""].filter(Boolean).join(" ")}>
    <span className={a.label}>{label}</span>
    {children}
    {hint && <span className={a.hint}>{hint}</span>}
  </label>
);

export const CheckField = ({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <label className={a.checkRow}>
    <input type="checkbox" className="ui-check" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span>{label}</span>
  </label>
);

export const ProgrammePicker = ({
  programmes,
  value,
  onChange,
}: {
  programmes: { id: string; title: string; is_published: boolean }[];
  value: string;
  onChange: (id: string) => void;
}) => (
  <select className="ui-select" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Programme">
    {programmes.map((p) => (
      <option key={p.id} value={p.id}>
        {p.title}
        {p.is_published ? " (active)" : ""}
      </option>
    ))}
  </select>
);
