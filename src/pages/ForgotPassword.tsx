import React, { useState } from "react";
import { Link } from "react-router";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { AuthCard, Field, FormBanner } from "../components/AuthCard";
import { Spinner } from "../components/Spinner";
import { requestPasswordReset } from "../helpers/supabaseAuth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <title>Reset your password | DMH</title>
      <AuthCard
        title="Reset your password"
        subtitle="Enter your email and we'll send you a link to choose a new password."
        footer={<Link to="/login">Back to log in</Link>}
      >
        {sent ? (
          <FormBanner kind="success">If an account exists for that email, a reset link is on its way. Check your inbox.</FormBanner>
        ) : (
          <form onSubmit={onSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
            {error && <FormBanner kind="error">{error}</FormBanner>}
            <Field label="Email address" htmlFor="email">
              <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Button type="submit" disabled={busy}>
              {busy ? (
                <>
                  <Spinner size="sm" /> Sending…
                </>
              ) : (
                "Send reset link"
              )}
            </Button>
          </form>
        )}
      </AuthCard>
    </>
  );
}
