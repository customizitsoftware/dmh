import React from "react";

// Simple accordion built on native <details>. `type` and `collapsible` are accepted for compatibility.
export const Accordion = ({ children }: { type?: string; collapsible?: boolean; children: React.ReactNode }) => (
  <div>{children}</div>
);
export const AccordionItem = ({ children }: { value?: string; children: React.ReactNode }) => (
  <details className="ui-accordion-item">{children}</details>
);
export const AccordionTrigger = ({ children }: { children: React.ReactNode }) => (
  <summary className="ui-accordion-trigger">{children}</summary>
);
export const AccordionContent = ({ children }: { children: React.ReactNode }) => (
  <div className="ui-accordion-content">{children}</div>
);
