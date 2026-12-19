import React, { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { AuthCard, Field, FormBanner } from "../components/AuthCard";
import { Spinner } from "../components/Spinner";
import { homeForRole, signIn, useAuth } from "../helpers/supabaseAuth";

const safeNext = (value: string | null): string | null =>
  value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/login") ? value : null;

export default function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (auth.status === "ready" && auth.session && auth.profile) {
    return <Navigate to={next ?? homeForRole(auth.profile.role)} replace />;
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const profile = await signIn(email, password);
      if (!profile) {
        setError("You are signed in, but we couldn't load your account. Please try again.");
      } else {
        navigate(next ?? homeForRole(profile.role), { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <title>Log in | DMH – Discipleship and Mentorship Hub</title>
      <AuthCard
        title="Log in"
        subtitle="Access your DMH portal."
        footer={
          <>
            New here? <Link to={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"}>Create an account</Link>
          </>
        }
      >
        <form onSubmit={onSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
          {error && <FormBanner kind="error">{error}</FormBanner>}
          <Field label="Email address" htmlFor="email">
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="password">
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? (
              <>
                <Spinner size="sm" /> Logging in…
              </>
            ) : (
              "Log in"
            )}
          </Button>
          <p style={{ margin: 0, textAlign: "center", fontSize: "0.92rem" }}>
            <Link to="/forgot-password">Forgot your password?</Link>
          </p>
        </form>
      </AuthCard>
    </>
  );
}
