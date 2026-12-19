import React from "react";

export const Select = ({
  id,
  value,
  onChange,
  options,
  placeholder = "Select an option",
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  placeholder?: string;
}) => (
  <select id={id} className="ui-select" value={value} onChange={(e) => onChange(e.target.value)}>
    <option value="">{placeholder}</option>
    {options.map((o) => (
      <option key={o} value={o}>
        {o}
      </option>
    ))}
  </select>
);
