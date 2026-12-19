import React, { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { AuthCard, Field, FormBanner } from "../components/AuthCard";
import { Spinner } from "../components/Spinner";
import { homeForRole, signUp, useAuth } from "../helpers/supabaseAuth";

type Errors = Partial<Record<"fullName" | "phone" | "email" | "password" | "confirm", string>>;

const safeNext = (value: string | null): string | null =>
  value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/signup") ? value : null;

export default function SignupPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);
  const [busy, setBusy] = useState(false);

  if (auth.status === "ready" && auth.session && auth.profile) {
    return <Navigate to={next ?? homeForRole(auth.profile.role)} replace />;
  }

  const validate = (): Errors => {
    const e: Errors = {};
    if (fullName.trim().length < 2) e.fullName = "Please enter your full name.";
    if (!/^\+?[\d\s()-]{7,20}$/.test(phone.trim())) e.phone = "Enter a valid WhatsApp number, e.g. +234 801 234 5678.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email address.";
    if (password.length < 8) e.password = "Your password must be at least 8 characters.";
    if (confirm !== password) e.confirm = "The two passwords don't match.";
    return e;
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setBusy(true);
    setFormError(null);
    try {
      const result = await signUp({ fullName, phone, email, password });
      if (result.needsConfirmation) setCheckEmail(true);
      else navigate(next ?? "/portal", { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (checkEmail) {
    return (
      <AuthCard
        title="Check your email"
        subtitle={`We sent a confirmation link to ${email.trim()}. Open it to activate your account, then log in.`}
        footer={<Link to="/login">Go to log in</Link>}
      >
        <FormBanner kind="success">Account created. Please confirm your email address.</FormBanner>
      </AuthCard>
    );
  }

  return (
    <>
      <title>Create an account | DMH – Discipleship and Mentorship Hub</title>
      <AuthCard
        title="Create your account"
        subtitle="Students use this account to learn, submit assessments, take exams and see results."
        footer={
          <>
            Already have an account? <Link to={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>Log in</Link>
          </>
        }
      >
        <form onSubmit={onSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
          {formError && <FormBanner kind="error">{formError}</FormBanner>}
          <Field label="Full name" htmlFor="fullName" error={errors.fullName}>
            <Input id="fullName" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>
          <Field label="WhatsApp number" htmlFor="phone" error={errors.phone}>
            <Input id="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label="Email address" htmlFor="email" error={errors.email}>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="password" error={errors.password}>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}>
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
                <Spinner size="sm" /> Creating account…
              </>
            ) : (
              "Create account"
            )}
          </Button>
        </form>
      </AuthCard>
    </>
  );
}
