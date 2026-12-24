import { useState, type FormEvent } from "react";
import { Link } from "../router";
import { supabase } from "../supabase";
import { AuthCard, Message } from "../ui";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    // Same answer whether or not the email has an account (docs/framing.md). Only rate limits are shown.
    if (error && error.status === 429) return setError("Too many emails were sent. Please wait a few minutes and try again.");
    setSent(true);
  }

  return (
    <AuthCard title="Forgot password">
      {sent ? (
        <Message kind="success">
          If an account exists for {email.trim()}, we sent a link to reset your password. Check your inbox (and spam folder).
        </Message>
      ) : (
        <form onSubmit={submit}>
          <p className="hint">Enter your account's email and we'll send you a link to set a new password.</p>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required autoFocus />
          </label>
          <Message kind="error">{error}</Message>
          <button type="submit" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
      <p className="links">
        <Link to="/sign-in">Back to sign in</Link>
      </p>
    </AuthCard>
  );
}
