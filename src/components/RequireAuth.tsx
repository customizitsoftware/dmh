import React from "react";
import { Navigate, useLocation } from "react-router";
import { Button } from "./Button";
import { Spinner } from "./Spinner";
import { AppRole, homeForRole, reloadProfile, signOut, useAuth } from "../helpers/supabaseAuth";

const centered: React.CSSProperties = {
  minHeight: "50vh",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--spacing-4)",
  padding: "var(--spacing-8) var(--spacing-4)",
  textAlign: "center",
};

/** Only lets signed-in people (optionally with certain roles) see its children. */
export const RequireAuth = ({ roles, children }: { roles?: AppRole[]; children: React.ReactNode }) => {
  const auth = useAuth();
  const location = useLocation();

  if (auth.status === "loading") {
    return (
      <div style={centered}>
        <Spinner size="lg" />
      </div>
    );
  }
  if (!auth.session) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (!auth.profile) {
    return (
      <div style={centered}>
        <p>We couldn't load your account. Check your connection and try again.</p>
        <div style={{ display: "flex", gap: "var(--spacing-3)" }}>
          <Button onClick={() => void reloadProfile()}>Try again</Button>
          <Button variant="outline" onClick={() => void signOut()}>
            Log out
          </Button>
        </div>
      </div>
    );
  }
  if (auth.profile.status === "suspended") {
    return (
      <div style={centered}>
        <h2>Account suspended</h2>
        <p>Your account has been suspended. Please contact the DMH team.</p>
        <Button variant="outline" onClick={() => void signOut()}>
          Log out
        </Button>
      </div>
    );
  }
  if (roles && !roles.includes(auth.profile.role)) {
    return <Navigate to={homeForRole(auth.profile.role)} replace />;
  }
  return <>{children}</>;
};

export default RequireAuth;
