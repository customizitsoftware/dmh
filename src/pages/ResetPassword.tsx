import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { AuthCard, Field, FormBanner } from "../components/AuthCard";
import { Spinner } from "../components/Spinner";
import { homeForRole, updatePassword, useAuth } from "../helpers/supabaseAuth";

export default function ResetPasswordPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (auth.status === "loading") return null;

  if (!auth.session) {
    return (
      <AuthCard
        title="Link expired"
        subtitle="This password reset link is invalid or has expired."
        footer={<Link to="/forgot-password">Request a new link</Link>}
      >
        <></>
      </AuthCard>
    );
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updatePassword(password);
      navigate(auth.profile ? homeForRole(auth.profile.role) : "/login", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <title>Choose a new password | DMH</title>
      <AuthCard title="Choose a new password" subtitle="Enter your new password below.">
        <form onSubmit={onSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
          {error && <FormBanner kind="error">{error}</FormBanner>}
          <Field label="New password" htmlFor="password">
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm">
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? (
              <>
                <Spinner size="sm" /> Saving…
              </>
            ) : (
              "Save new password"
            )}
          </Button>
        </form>
      </AuthCard>
    </>
  );
}
