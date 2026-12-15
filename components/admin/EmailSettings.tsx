"use client";

import { useCallback, useEffect, useState } from "react";

type EmailStatus = {
  configured: boolean;
  notificationReady: boolean;
  host: string;
  port: number;
  secure: boolean;
  fromAddress: string;
  fromName: string;
  notificationTo: string;
  missing: string[];
  transport: "SMTP";
};

export default function EmailSettings() {
  const [email, setEmail] = useState<EmailStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/email", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Could not read email settings.");
      setEmail(result.email as EmailStatus);
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not read email settings." });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadStatus(); }, [loadStatus]);

  async function sendTest() {
    setTesting(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test" }),
      });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Test email could not be sent.");
      setNotice({ type: "success", message: `Test email sent to ${result.result.to}. Check that inbox and its spam folder.` });
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Test email could not be sent." });
    } finally { setTesting(false); }
  }

  async function copyExample() {
    const text = [
      "SMTP_HOST=smtp.gmail.com",
      "SMTP_PORT=465",
      "SMTP_SECURE=true",
      "SMTP_USER=your-email@gmail.com",
      "SMTP_PASSWORD=your-app-password",
      'SMTP_FROM="AmanWebHead <your-email@gmail.com>"',
      "SMTP_FROM_NAME=AmanWebHead",
      "SMTP_NOTIFICATION_TO=your-inbox@gmail.com",
      "SMTP_REPLY_TO=your-email@gmail.com",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setNotice({ type: "success", message: "SMTP example copied. Replace the placeholder values before adding it to .env.local." });
    } catch {
      setNotice({ type: "error", message: "Clipboard access was blocked. Copy the example from the setup instructions instead." });
    }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.replace("/admin/login");
  }

  return (
    <main className="admin-dashboard admin-email-page">
      <header className="admin-topbar">
        <a className="admin-wordmark" href="/" aria-label="AmanWebHead home"><img src="/assets/aman-nemo-monogram-logo.webp" alt="Aman Nemo" width={340} height={50} /></a>
        <div className="admin-topbar-center"><span className="admin-live-dot" /> PRIVATE CONTENT STUDIO</div>
        <nav className="admin-topbar-actions" aria-label="Admin navigation">
          <a href="/admin" className="admin-quiet-button">Dashboard</a>
          <a href="/admin/builder" className="admin-quiet-button">Website editor</a>
          <a href="/admin/projects" className="admin-quiet-button">Projects</a>
          <a href="/admin/profile" className="admin-quiet-button">Profile</a>
          <a href="/admin/media" className="admin-quiet-button">Media</a>
          <a href="/admin/leads" className="admin-quiet-button">Leads</a>
          <a href="/admin/settings" className="admin-quiet-button">Settings</a>
          <button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button>
        </nav>
      </header>

      <div className="admin-main-wrap">
        <section className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">AMANWEBHEAD / COMMUNICATION</p>
            <h1>Email <em>delivery.</em></h1>
            <p className="admin-page-description">Configure SMTP notifications and send project replies from your private lead inbox.</p>
          </div>
          <div className="admin-email-status-summary">
            <span className={`admin-email-status-indicator${email?.configured ? " is-ready" : ""}`} />
            <strong>{loading ? "Checking configuration" : email?.notificationReady ? "Email notifications ready" : email?.configured ? "SMTP ready · notification recipient missing" : "SMTP not configured"}</strong>
            <small>Secrets are read only from server environment variables.</small>
          </div>
        </section>

        {notice ? <div className={`admin-notice admin-notice--${notice.type}`} role="status">{notice.message}</div> : null}

        <div className="admin-email-layout">
          <section className="admin-email-panel">
            <div className="admin-section-kicker">SMTP CONNECTION</div>
            <h2>Current configuration</h2>
            {loading ? <p className="admin-email-muted">Reading server configuration…</p> : email ? (
              <div className="admin-email-config-grid">
                <div><small>SMTP HOST</small><strong>{email.host}</strong></div>
                <div><small>PORT / ENCRYPTION</small><strong>{email.port} · {email.secure ? "Implicit TLS" : "STARTTLS"}</strong></div>
                <div><small>SENDER</small><strong>{email.fromAddress}</strong></div>
                <div><small>NOTIFICATION RECIPIENT</small><strong>{email.notificationTo}</strong></div>
                <div><small>AUTHENTICATION</small><strong>{email.configured ? "Credentials detected" : "Incomplete"}</strong></div>
                <div><small>TRANSPORT</small><strong>SMTP</strong></div>
              </div>
            ) : <p className="admin-email-muted">Email settings could not be loaded.</p>}
            {email && !email.notificationReady ? (
              <div className="admin-email-missing"><strong>Configuration needed</strong><p>Add these values to your project&apos;s <code>.env.local</code>: {email.missing.join(", ") || "SMTP settings"}.</p></div>
            ) : null}
            <div className="admin-email-actions">
              <button type="button" className="admin-primary-button" onClick={() => void sendTest()} disabled={loading || testing || !email?.notificationReady}>{testing ? "Sending test email…" : "Send test email"}<span>↗</span></button>
              <button type="button" className="admin-quiet-button" onClick={() => void loadStatus()} disabled={loading}>Refresh status ↻</button>
            </div>
          </section>

          <section className="admin-email-panel admin-email-setup-panel">
            <div className="admin-section-kicker">ONE-TIME SETUP</div>
            <h2>Connect your mailbox</h2>
            <p>SMTP passwords are never saved in the CMS or returned by its API. Add credentials to the local environment file on the server running Next.js.</p>
            <ol className="admin-email-steps">
              <li>Open <code>.env.local</code> in the root of your project.</li>
              <li>Paste the SMTP settings below and replace every placeholder.</li>
              <li>Save the file and restart the Next.js server.</li>
              <li>Return here and send a test email.</li>
            </ol>
            <pre className="admin-email-code"><code>{`SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM="AmanWebHead <your-email@gmail.com>"
SMTP_FROM_NAME=AmanWebHead
SMTP_NOTIFICATION_TO=your-inbox@gmail.com
SMTP_REPLY_TO=your-email@gmail.com`}</code></pre>
            <button type="button" className="admin-quiet-button" onClick={() => void copyExample()}>Copy example configuration ⧉</button>
            <p className="admin-email-footnote">For Gmail, use an App Password with an account that has 2-Step Verification enabled. Do not use your normal account password. Other SMTP providers may require a different host, port or encryption mode.</p>
          </section>
        </div>

        <section className="admin-email-panel admin-email-behavior">
          <div className="admin-section-kicker">AUTOMATED COMMUNICATION</div>
          <h2>What happens after setup?</h2>
          <div className="admin-email-behavior-grid">
            <article><span>01</span><strong>New inquiry arrives</strong><p>The public form saves the lead first, then sends an alert to your notification recipient. Email failure never discards the submitted inquiry.</p></article>
            <article><span>02</span><strong>You open the lead inbox</strong><p>Review the project brief, service, budget and contact details at <a href="/admin/leads">/admin/leads</a>.</p></article>
            <article><span>03</span><strong>You send a reply</strong><p>Compose an email inside the lead record. Successful outgoing replies are saved to that lead&apos;s communication history.</p></article>
          </div>
        </section>
      </div>
    </main>
  );
}
