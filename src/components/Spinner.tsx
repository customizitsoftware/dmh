import React from "react";

export const Spinner = ({ size = "md" }: { size?: "sm" | "md" | "lg" }) => (
  <span className={`ui-spinner ui-spinner-${size}`} role="status" aria-label="Loading" />
);
