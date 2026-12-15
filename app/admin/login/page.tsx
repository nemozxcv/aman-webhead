"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not sign in.");
      router.replace("/admin");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-login-wrap">
      <div className="admin-login-card">
        <div className="admin-brand-mark"><img src="/assets/aman-nemo-monogram-logo.webp" alt="Aman Nemo" width={340} height={50} /></div>
        <p className="admin-eyebrow">AMANWEBHEAD · PRIVATE AREA</p>
        <h1>Welcome back.</h1>
        <p className="admin-login-copy">Sign in to manage your portfolio content and projects.</p>

        <form className="admin-form admin-login-form" onSubmit={handleSubmit}>
          <label className="admin-field">
            <span>Username</span>
            <input
              autoComplete="username"
              name="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Your admin username"
              required
            />
          </label>
          <label className="admin-field">
            <span>Password</span>
            <input
              autoComplete="current-password"
              name="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your admin password"
              required
            />
          </label>
          {error ? <p className="admin-error" role="alert">{error}</p> : null}
          <button className="admin-primary-button" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in to dashboard"}
            <span aria-hidden="true">↗</span>
          </button>
        </form>
        <a className="admin-back-link" href="/">← Back to portfolio</a>
      </div>
      <p className="admin-login-foot">CONTENT MANAGEMENT · LOCAL FILE STORAGE</p>
    </main>
  );
}
