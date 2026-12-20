import React from "react";
import { Link } from "react-router";
import { Button } from "./Button";
import { useAuth } from "../helpers/supabaseAuth";
import { isStaffRole, useOpenProgramme } from "../helpers/useOpenProgramme";

/**
 * "Apply for Mentorship" button. Hidden for admins, and only offered while a programme is active.
 */
export const ApplyCta = ({
  size = "lg",
  className,
  label = "Apply for Mentorship",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}) => {
  const auth = useAuth();
  const { loading, programme } = useOpenProgramme();
  if (isStaffRole(auth.profile?.role)) return null;
  if (loading) return null;
  if (!programme) {
    return (
      <Button size={size} className={className} disabled>
        Applications are closed
      </Button>
    );
  }
  return (
    <Button asChild size={size} className={className}>
      <Link to="/apply">{label}</Link>
    </Button>
  );
};

export default ApplyCta;
