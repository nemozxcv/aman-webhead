"use client";

import { useEffect, useState, type FormEvent } from "react";

type SubmissionState = { type: "success" | "error"; message: string } | null;

const SERVICE_OPTIONS = [
  "WordPress development",
  "Shopify development",
  "WooCommerce development",
  "Custom PHP & API development",
  "Headless commerce",
  "Website performance & technical SEO",
  "Website maintenance",
  "Other / not sure yet",
];

const BUDGET_OPTIONS = [
  "Not decided yet",
  "Under ₹25,000",
  "₹25,000 – ₹50,000",
  "₹50,000 – ₹1,00,000",
  "₹1,00,000 – ₹2,50,000",
  "₹2,50,000+",
];

export default function InquiryForm() {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<SubmissionState>(null);
  const [values, setValues] = useState({
    name: "", email: "", phone: "", company: "",
    service: "WordPress development", budget: "Not decided yet", message: "", website: "",
  });

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape" && !sending) setOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, sending]);

  function update<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    if (result) setResult(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setResult(null);
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Your inquiry could not be sent. Please try again.");
      setResult({ type: "success", message: payload.message || "Thank you. Your inquiry has been received." });
      setValues({ name: "", email: "", phone: "", company: "", service: "WordPress development", budget: "Not decided yet", message: "", website: "" });
    } catch (error) {
      setResult({ type: "error", message: error instanceof Error ? error.message : "Your inquiry could not be sent. Please try again." });
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="inquiry-trigger-wrap">
        <span className="inquiry-trigger-note">Have a project in mind?</span>
        <button type="button" className="inquiry-trigger" onClick={() => { setResult(null); setOpen(true); }}>
          Start a project inquiry <span aria-hidden="true">↗</span>
        </button>
      </div>

      {open ? (
        <div className="inquiry-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !sending) setOpen(false); }}>
          <section className="inquiry-modal" role="dialog" aria-modal="true" aria-labelledby="inquiry-modal-title">
            <div className="inquiry-modal-heading">
              <div>
                <span className="inquiry-kicker">AMANWEBHEAD / PROJECT ENQUIRY</span>
                <h2 id="inquiry-modal-title">Let's build something <em>useful.</em></h2>
                <p>Share a few details about your project. I'll review your brief and get back to you.</p>
              </div>
              <button type="button" className="inquiry-modal-close" onClick={() => setOpen(false)} disabled={sending} aria-label="Close inquiry form">×</button>
            </div>

            {result?.type === "success" ? (
              <div className="inquiry-success" role="status">
                <span className="inquiry-success-mark">✓</span>
                <strong>Inquiry received.</strong>
                <p>{result.message}</p>
                <button type="button" className="inquiry-submit" onClick={() => { setOpen(false); setResult(null); }}>Close <span>↗</span></button>
              </div>
            ) : (
              <form className="inquiry-form" onSubmit={submit}>
                <div className="inquiry-form-grid">
                  <label><span>Your name *</span><input autoFocus required minLength={2} maxLength={100} autoComplete="name" value={values.name} onChange={(event) => update("name", event.target.value)} placeholder="Name" /></label>
                  <label><span>Email address *</span><input required type="email" maxLength={180} autoComplete="email" value={values.email} onChange={(event) => update("email", event.target.value)} placeholder="you@company.com" /></label>
                  <label><span>Phone / WhatsApp</span><input type="tel" maxLength={40} autoComplete="tel" value={values.phone} onChange={(event) => update("phone", event.target.value)} placeholder="Optional" /></label>
                  <label><span>Company / brand</span><input maxLength={140} autoComplete="organization" value={values.company} onChange={(event) => update("company", event.target.value)} placeholder="Optional" /></label>
                  <label><span>What do you need? *</span><select required value={values.service} onChange={(event) => update("service", event.target.value)}>{SERVICE_OPTIONS.map((service) => <option key={service} value={service}>{service}</option>)}</select></label>
                  <label><span>Approximate budget</span><select value={values.budget} onChange={(event) => update("budget", event.target.value)}>{BUDGET_OPTIONS.map((budget) => <option key={budget} value={budget}>{budget}</option>)}</select></label>
                  <label className="inquiry-field-wide"><span>Tell me about the project *</span><textarea required minLength={20} maxLength={3000} rows={5} value={values.message} onChange={(event) => update("message", event.target.value)} placeholder="What are you looking to build, improve or solve? A few details are enough to get started." /></label>
                </div>
                <label className="inquiry-honeypot" aria-hidden="true" tabIndex={-1}>Leave this field empty<input name="website" autoComplete="off" tabIndex={-1} value={values.website} onChange={(event) => update("website", event.target.value)} /></label>
                {result?.type === "error" ? <p className="inquiry-error" role="alert">{result.message}</p> : null}
                <div className="inquiry-form-footer">
                  <p>Your details are used only to respond to this inquiry.</p>
                  <button type="submit" className="inquiry-submit" disabled={sending}>{sending ? "Sending…" : "Send inquiry"}<span>↗</span></button>
                </div>
              </form>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
