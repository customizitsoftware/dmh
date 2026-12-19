import React from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", asChild = false, className, children, type, ...rest }, ref) => {
    const cls = ["ui-btn", `ui-btn-${variant}`, `ui-btn-${size}`, className].filter(Boolean).join(" ");
    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<{ className?: string }>;
      return React.cloneElement(child, { className: [cls, child.props.className].filter(Boolean).join(" ") });
    }
    return (
      <button ref={ref} type={type ?? "button"} className={cls} {...rest}>
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
