import { useState, type FormEvent } from "react";
import { Link, navigate } from "../router";
import { supabase } from "../supabase";
import { AuthCard, Message } from "../ui";

/** Opened from the reset link in the email; the link signs the user in for this one purpose. */
export function ResetPassword({ hasSession }: { hasSession: boolean }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!hasSession) {
    return (
      <AuthCard title="Set a new password">
        <Message kind="error">This reset link is invalid or has expired.</Message>
        <p className="links">
          <Link to="/forgot-password">Send a new link</Link>
        </p>
      </AuthCard>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    navigate("/");
  }

  return (
    <AuthCard title="Set a new password">
      <form onSubmit={submit}>
        <label>
          New password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required autoFocus />
          <small>At least 8 characters</small>
        </label>
        <label>
          Confirm new password
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
        </label>
        <Message kind="error">{error}</Message>
        <button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save new password"}
        </button>
      </form>
    </AuthCard>
  );
}
