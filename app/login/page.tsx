"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

// Real accounts through Supabase Auth. The public URL and anon key come
// from the site settings in Vercel. Passwords go straight to Supabase
// and are never stored by PictureMyRoom.
function supabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export default function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [signedInAs, setSignedInAs] = useState("");

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      if (data.session?.user?.email) setSignedInAs(data.session.user.email);
    });
  }, []);

  async function submit() {
    const sb = supabase();
    if (!sb) { setMessage("Accounts are not configured yet. Please try again later."); return; }
    if (!email.trim() || password.length < 6) {
      setMessage("Enter your email and a password of at least 6 characters.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (mode === "up") {
        const { data, error } = await sb.auth.signUp({ email: email.trim(), password });
        if (error) setMessage(error.message);
        else if (data.session?.user?.email) {
          setSignedInAs(data.session.user.email);
          setMessage("Your account is ready. You are signed in.");
        } else setMessage("Account created. Check your email and tap the confirmation link, then sign in here.");
      } else {
        const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) setMessage(error.message);
        else if (data.user?.email) {
          setSignedInAs(data.user.email);
          setMessage("Welcome back. You are signed in.");
        }
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  async function signOut() {
    const sb = supabase();
    if (sb) await sb.auth.signOut();
    setSignedInAs("");
    setMessage("You are signed out.");
  }

  return (
    <main className="auth-wrap"><div className="auth-card">
      <h1>{mode === "in" ? "Sign in" : "Create your free account"}</h1>
      <p>Your account keeps your room designs together. Your first 5 designs are free with no account. A free account then gives you 2 designs a week. No card is required.</p>
      {signedInAs ? (
        <div>
          <p>You are signed in as <strong>{signedInAs}</strong>.</p>
          <p><a className="cta" href="/studio">Go to the Studio</a></p>
          <button type="button" className="btn-secondary" onClick={signOut} style={{ marginTop: 14 }}>Sign out</button>
        </div>
      ) : (
        <div>
          <label style={{ display: "block", marginTop: 16 }}>Email
            <input id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ marginTop: 8 }} />
          </label>
          <label style={{ display: "block", marginTop: 16 }}>Password
            <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} style={{ marginTop: 8 }} />
          </label>
          <button type="button" className="cta" onClick={submit} disabled={busy} style={{ marginTop: 24, width: "100%" }}>
            {busy ? "Please wait" : mode === "in" ? "Sign in" : "Create account"}
          </button>
          <p style={{ marginTop: 16 }}>
            {mode === "in" ? (
              <>New here? <button type="button" onClick={() => setMode("up")}>Create a free account</button></>
            ) : (
              <>Already have an account? <button type="button" onClick={() => setMode("in")}>Sign in</button></>
            )}
          </p>
        </div>
      )}
      <p style={{ marginTop: 16, fontSize: 14 }}>By continuing you agree to our <a href="/privacy">privacy policy and affiliate disclosure</a>. New to PictureMyRoom? <a href="/studio">Try 5 free designs</a> with no account.</p>
      {message ? <p role="status" style={{ marginTop: 16 }}>{message}</p> : null}
    </div></main>
  );
}
