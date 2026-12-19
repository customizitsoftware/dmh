import React from "react";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={["ui-textarea", className].filter(Boolean).join(" ")} {...props} />
  ),
);
Textarea.displayName = "Textarea";
