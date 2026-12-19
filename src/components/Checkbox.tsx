import React from "react";

export const Checkbox = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">>(
  ({ className, ...props }, ref) => (
    <input ref={ref} type="checkbox" className={["ui-check", className].filter(Boolean).join(" ")} {...props} />
  ),
);
Checkbox.displayName = "Checkbox";
