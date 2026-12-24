import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { ForgotPassword } from "./pages/ForgotPassword";
import { Pantry } from "./pages/Pantry";
import { ResetPassword } from "./pages/ResetPassword";
import { SignIn } from "./pages/SignIn";
import { SignUp } from "./pages/SignUp";
import { navigate, usePath } from "./router";
import { supabase } from "./supabase";

export function App() {
  const path = usePath();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // The reset-password email link signs the user in for this purpose: send them to the form.
      if (event === "PASSWORD_RECOVERY") navigate("/reset-password");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <p className="loading">Loading…</p>;

  if (path === "/reset-password") return <ResetPassword hasSession={session !== null} />;

  if (!session) {
    if (path === "/sign-up") return <SignUp />;
    if (path === "/forgot-password") return <ForgotPassword />;
    return <SignIn />;
  }

  // Signed in: the account pages lead back to the pantry.
  if (path !== "/") {
    window.history.replaceState(null, "", "/");
  }
  const name = (session.user.user_metadata?.username as string | undefined) ?? session.user.email ?? "";
  return <Pantry displayName={name} />;
}
