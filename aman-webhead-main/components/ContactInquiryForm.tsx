"use client";

import { useState, type FormEvent } from "react";

type Result = { type: "success" | "error"; message: string } | null;

const SERVICES = [
  "WordPress development", "Shopify development", "WooCommerce development",
  "Custom PHP & API development", "Headless commerce",
  "Website performance & technical SEO", "Website maintenance", "Other / not sure yet",
];
const BUDGETS = [
  "Not decided yet", "Under ₹25,000", "₹25,000 – ₹50,000", "₹50,000 – ₹1,00,000",
  "₹1,00,000 – ₹2,50,000", "₹2,50,000+",
];

export default function ContactInquiryForm() {
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [values, setValues] = useState({
    name: "", email: "", phone: "", company: "", service: SERVICES[0],
    budget: BUDGETS[0], message: "", timeline: "", referenceUrl: "", website: "",
  });

  function update(key: keyof typeof values, value: string) {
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
        body: JSON.stringify({ ...values, message: [values.message, values.timeline ? `Project timeline: ${values.timeline}` : "", values.referenceUrl ? `Project reference: ${values.referenceUrl}` : ""].filter(Boolean).join("\n\n") }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Your inquiry could not be sent. Please try again.");
      setResult({ type: "success", message: payload.message || "Thank you. Your inquiry has been received." });
      setValues({ name: "", email: "", phone: "", company: "", service: SERVICES[0], budget: BUDGETS[0], message: "", timeline: "", referenceUrl: "", website: "" });
    } catch (error) {
      setResult({ type: "error", message: error instanceof Error ? error.message : "Your inquiry could not be sent. Please try again." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="contact-page-form-shell">
      <div className="contact-page-form-heading">
        <span className="inquiry-kicker">AMANWEBHEAD / PROJECT ENQUIRY</span>
        <h2>Tell me what you’re <em>building.</em></h2>
        <p>A few details will help me understand your goals and suggest a practical next step.</p>
      </div>
      {result?.type === "success" ? (
        <div className="inquiry-success" role="status" aria-live="polite">
          <span className="inquiry-success-mark" aria-hidden="true">✓</span>
          <strong>Inquiry received.</strong>
          <p>{result.message}</p>
          <p>I’ll review the details and follow up using the contact information you provided.</p>
        </div>
      ) : (
        <form className="inquiry-form contact-page-form" onSubmit={submit}>
          <div className="inquiry-form-grid">
            <label><span>Your name *</span><input required minLength={2} maxLength={100} autoComplete="name" value={values.name} onChange={(event) => update("name", event.target.value)} placeholder="Name" /></label>
            <label><span>Email address *</span><input required type="email" maxLength={180} autoComplete="email" value={values.email} onChange={(event) => update("email", event.target.value)} placeholder="you@company.com" /></label>
            <label><span>Phone / WhatsApp</span><input type="tel" maxLength={40} autoComplete="tel" value={values.phone} onChange={(event) => update("phone", event.target.value)} placeholder="Optional" /></label>
            <label><span>Company / brand</span><input maxLength={140} autoComplete="organization" value={values.company} onChange={(event) => update("company", event.target.value)} placeholder="Optional" /></label>
            <label><span>What do you need? *</span><select required value={values.service} onChange={(event) => update("service", event.target.value)}>{SERVICES.map((service) => <option key={service}>{service}</option>)}</select></label>
            <label><span>Approximate budget</span><select value={values.budget} onChange={(event) => update("budget", event.target.value)}>{BUDGETS.map((budget) => <option key={budget}>{budget}</option>)}</select></label>
            <label className="inquiry-field-wide"><span>Project timeline</span><input maxLength={120} value={values.timeline} onChange={(event) => update("timeline", event.target.value)} placeholder="e.g. Ideally within 4–6 weeks (optional)" /></label>
            <label className="inquiry-field-wide"><span>Project reference URL</span><input type="url" maxLength={500} value={values.referenceUrl} onChange={(event) => update("referenceUrl", event.target.value)} placeholder="https://example.com (optional)" /></label>
            <label className="inquiry-field-wide"><span>Tell me about the project *</span><textarea required minLength={20} maxLength={2200} rows={6} value={values.message} onChange={(event) => update("message", event.target.value)} placeholder="What are you looking to build, improve or solve? Share your goals, key requirements and anything else that would be useful." /></label>
          </div>
          <label className="inquiry-honeypot" aria-hidden="true" tabIndex={-1}>Leave this field empty<input name="website" autoComplete="off" tabIndex={-1} value={values.website} onChange={(event) => update("website", event.target.value)} /></label>
          {result?.type === "error" ? <p className="inquiry-error" role="alert">{result.message}</p> : null}
          <div className="inquiry-form-footer">
            <p>Your details are used only to respond to this project inquiry. No obligation to proceed.</p>
            <button type="submit" className="inquiry-submit" disabled={sending}>{sending ? "Sending…" : "Send inquiry"}<span aria-hidden="true">↗</span></button>
          </div>
        </form>
      )}
    </div>
  );
}
