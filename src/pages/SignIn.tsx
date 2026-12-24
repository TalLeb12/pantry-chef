import { useState, type FormEvent } from "react";
import { api } from "../api";
import { Link, navigate } from "../router";
import { supabase } from "../supabase";
import { AuthCard, errorText, Message } from "../ui";

export function SignIn() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { session } = await api<{ session: { access_token: string; refresh_token: string } }>("/api/login", {
        method: "POST",
        body: { identifier, password },
      });
      const { error: sessionError } = await supabase.auth.setSession(session);
      if (sessionError) throw sessionError;
      navigate("/");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Sign in">
      <form onSubmit={submit}>
        <label>
          Email or username
          <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required autoFocus />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        <Message kind="error">{error}</Message>
        <button type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="links">
        <Link to="/forgot-password">Forgot password?</Link>
        <span>
          New here? <Link to="/sign-up">Create an account</Link>
        </span>
      </p>
    </AuthCard>
  );
}
