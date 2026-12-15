"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type LeadStatus = "new" | "contacted" | "qualified" | "won" | "lost" | "archived";
type LeadPriority = "low" | "normal" | "high" | "urgent";
type FollowUpFilter = "all" | "overdue" | "today" | "upcoming" | "unscheduled";
type LeadView = "list" | "pipeline";
type LeadEvent = { id: string; kind: "created" | "status" | "note" | "email" | "priority" | "assignment" | "follow_up" | "tags"; summary: string; createdAt: string };
type LeadEmail = { id: string; direction: "outbound"; subject: string; body: string; messageId: string; sentAt: string };
type Lead = {
  id: string; name: string; email: string; phone: string; company: string; service: string;
  budget: string; message: string; source: string; status: LeadStatus; priority: LeadPriority;
  assignedTo: string; followUpAt: string; nextAction: string; tags: string[]; internalNotes: string;
  createdAt: string; updatedAt: string; history: LeadEvent[]; emails: LeadEmail[];
};
type Filter = "all" | LeadStatus;

const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New", contacted: "Contacted", qualified: "Qualified", won: "Won", lost: "Lost", archived: "Archived",
};
const PRIORITY_LABELS: Record<LeadPriority, string> = { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" };
const PIPELINE_STATUSES: LeadStatus[] = ["new", "contacted", "qualified", "won", "lost", "archived"];

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatDay(value: string) {
  if (!value) return "Not scheduled";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "Invalid date" : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function todayKey() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function followUpBucket(value: string): "overdue" | "today" | "upcoming" | "unscheduled" {
  if (!value) return "unscheduled";
  const today = todayKey();
  if (value < today) return "overdue";
  if (value === today) return "today";
  return "upcoming";
}

function isOpenLead(lead: Lead) {
  return lead.status !== "won" && lead.status !== "lost" && lead.status !== "archived";
}

function escapeCsv(value: string) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export default function LeadInbox() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [followUpFilter, setFollowUpFilter] = useState<FollowUpFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | LeadPriority>("all");
  const [view, setView] = useState<LeadView>("list");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<LeadStatus>("new");
  const [priority, setPriority] = useState<LeadPriority>("normal");
  const [assignedTo, setAssignedTo] = useState("");
  const [followUpAt, setFollowUpAt] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [notes, setNotes] = useState("");
  const [replySubject, setReplySubject] = useState("Re: Your project inquiry");
  const [replyMessage, setReplyMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  const syncEditor = useCallback((lead: Lead | undefined) => {
    if (!lead) {
      setStatus("new"); setPriority("normal"); setAssignedTo(""); setFollowUpAt(""); setNextAction(""); setTagsText(""); setNotes(""); setReplySubject("Re: Your project inquiry");
      return;
    }
    setStatus(lead.status);
    setPriority(lead.priority || "normal");
    setAssignedTo(lead.assignedTo || "");
    setFollowUpAt(lead.followUpAt || "");
    setNextAction(lead.nextAction || "");
    setTagsText((lead.tags || []).join(", "));
    setNotes(lead.internalNotes || "");
    setReplySubject(`Re: ${lead.service} project inquiry`);
  }, []);

  const loadLeads = useCallback(async (keepSelection = true) => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/leads", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Could not load inquiries.");
      const loaded = result.leads as Lead[];
      setLeads(loaded);
      const currentSelectedId = selectedIdRef.current;
      const nextId = keepSelection && loaded.some((lead) => lead.id === currentSelectedId) ? currentSelectedId : loaded[0]?.id ?? "";
      setSelectedId(nextId);
      syncEditor(loaded.find((lead) => lead.id === nextId));
      setNotice(null);
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not load inquiries." });
    } finally { setLoading(false); }
  }, [syncEditor]);

  useEffect(() => { void loadLeads(false); }, [loadLeads]);

  const visibleLeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesFilter = filter === "all" || lead.status === filter;
      const matchesSearch = !query || [lead.name, lead.email, lead.company, lead.service, lead.message, lead.assignedTo, ...(lead.tags || [])].join(" ").toLowerCase().includes(query);
      const bucket = followUpBucket(lead.followUpAt || "");
      const matchesFollowUp = followUpFilter === "all" || (isOpenLead(lead) && bucket === followUpFilter);
      const matchesPriority = priorityFilter === "all" || (lead.priority || "normal") === priorityFilter;
      return matchesFilter && matchesSearch && matchesFollowUp && matchesPriority;
    }).sort((a, b) => {
      const aBucket = followUpBucket(a.followUpAt || "");
      const bBucket = followUpBucket(b.followUpAt || "");
      const dueRank = (bucket: string) => bucket === "overdue" ? 0 : bucket === "today" ? 1 : bucket === "upcoming" ? 2 : 3;
      if (dueRank(aBucket) !== dueRank(bBucket)) return dueRank(aBucket) - dueRank(bBucket);
      if (a.followUpAt && b.followUpAt && a.followUpAt !== b.followUpAt) return a.followUpAt.localeCompare(b.followUpAt);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [leads, filter, followUpFilter, priorityFilter, search]);

  const selectedLead = leads.find((lead) => lead.id === selectedId) ?? null;
  const newCount = leads.filter((lead) => lead.status === "new").length;
  const activeCount = leads.filter((lead) => lead.status === "contacted" || lead.status === "qualified").length;
  const overdueCount = leads.filter((lead) => isOpenLead(lead) && followUpBucket(lead.followUpAt || "") === "overdue").length;
  const todayCount = leads.filter((lead) => isOpenLead(lead) && followUpBucket(lead.followUpAt || "") === "today").length;
  const priorityCount = leads.filter((lead) => isOpenLead(lead) && (lead.priority === "high" || lead.priority === "urgent")).length;

  function selectLead(lead: Lead) {
    setSelectedId(lead.id);
    syncEditor(lead);
    setReplyMessage("");
    setNotice(null);
  }

  async function saveLead() {
    if (!selectedLead) return;
    setSaving(true);
    try {
      const tags = [...new Set(tagsText.split(",").map((tag) => tag.trim()).filter(Boolean))];
      if (tags.length > 10) throw new Error("Use 10 tags or fewer.");
      const response = await fetch("/api/admin/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedLead.id, status, internalNotes: notes, priority, assignedTo,
          followUpAt, nextAction, tags,
        }),
      });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "Could not save inquiry changes.");
      const updated = result.lead as Lead;
      setLeads((current) => current.map((lead) => lead.id === updated.id ? updated : lead));
      syncEditor(updated);
      setNotice({ type: "success", message: "Lead details and follow-up plan saved." });
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Could not save inquiry changes." });
    } finally { setSaving(false); }
  }

  async function sendReply() {
    if (!selectedLead) return;
    if (!replySubject.trim() || !replyMessage.trim()) {
      setNotice({ type: "error", message: "Enter an email subject and message before sending." });
      return;
    }
    setSendingReply(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reply", id: selectedLead.id, subject: replySubject, message: replyMessage }),
      });
      const result = await response.json();
      if (response.status === 401) { window.location.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(result.error || "The email could not be sent.");
      const updated = result.lead as Lead;
      setLeads((current) => current.map((lead) => lead.id === updated.id ? updated : lead));
      setReplyMessage("");
      setNotice({ type: "success", message: `Email sent successfully to ${updated.email}.` });
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "The email could not be sent." });
    } finally { setSendingReply(false); }
  }

  function exportCsv() {
    const header = ["Name", "Email", "Phone", "Company", "Service", "Budget", "Message", "Status", "Priority", "Assigned to", "Follow-up date", "Next action", "Tags", "Created", "Internal notes"];
    const rows = visibleLeads.map((lead) => [lead.name, lead.email, lead.phone, lead.company, lead.service, lead.budget, lead.message, lead.status, lead.priority || "normal", lead.assignedTo || "", lead.followUpAt || "", lead.nextAction || "", (lead.tags || []).join(" | "), lead.createdAt, lead.internalNotes]);
    const csv = [header, ...rows].map((row) => row.map((cell) => escapeCsv(String(cell ?? ""))).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `amanwebhead-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.replace("/admin/login");
  }

  function followUpLabel(lead: Lead) {
    const bucket = followUpBucket(lead.followUpAt || "");
    if (bucket === "overdue") return "Overdue";
    if (bucket === "today") return "Due today";
    if (bucket === "upcoming") return formatDay(lead.followUpAt);
    return "No follow-up";
  }

  return (
    <main className="admin-dashboard admin-leads-page">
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
          <a href="/admin/email" className="admin-quiet-button">Email</a>
          <button className="admin-quiet-button" type="button" onClick={logout}>Sign out</button>
        </nav>
      </header>

      <div className="admin-main-wrap">
        <section className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">AMANWEBHEAD / CLIENT PIPELINE</p>
            <h1>Lead <em>workspace.</em></h1>
            <p className="admin-page-description">Prioritise opportunities, assign ownership and keep every follow-up visible.</p>
          </div>
          <div className="admin-heading-stats admin-lead-pipeline-stats">
            <div><strong>{leads.length}</strong><span>TOTAL LEADS</span></div>
            <div><strong>{newCount}</strong><span>NEW</span></div>
            <div><strong>{activeCount}</strong><span>IN PROGRESS</span></div>
            <div className={overdueCount ? "is-warning" : ""}><strong>{overdueCount}</strong><span>OVERDUE</span></div>
            <div className={todayCount ? "is-warning" : ""}><strong>{todayCount}</strong><span>DUE TODAY</span></div>
            <div><strong>{priorityCount}</strong><span>HIGH PRIORITY</span></div>
          </div>
        </section>

        {notice ? <div className={`admin-notice admin-notice--${notice.type}`} role="status">{notice.message}</div> : null}

        <section className="admin-lead-followup-summary" aria-label="Follow-up overview">
          <button type="button" className={followUpFilter === "overdue" ? "is-active is-overdue" : "is-overdue"} onClick={() => setFollowUpFilter(followUpFilter === "overdue" ? "all" : "overdue")}><strong>{overdueCount}</strong><span>Overdue follow-ups</span><small>Needs attention</small></button>
          <button type="button" className={followUpFilter === "today" ? "is-active" : ""} onClick={() => setFollowUpFilter(followUpFilter === "today" ? "all" : "today")}><strong>{todayCount}</strong><span>Due today</span><small>Scheduled for today</small></button>
          <button type="button" className={followUpFilter === "upcoming" ? "is-active" : ""} onClick={() => setFollowUpFilter(followUpFilter === "upcoming" ? "all" : "upcoming")}><strong>{leads.filter((lead) => isOpenLead(lead) && followUpBucket(lead.followUpAt || "") === "upcoming").length}</strong><span>Upcoming</span><small>Future follow-ups</small></button>
          <button type="button" className={followUpFilter === "unscheduled" ? "is-active" : ""} onClick={() => setFollowUpFilter(followUpFilter === "unscheduled" ? "all" : "unscheduled")}><strong>{leads.filter((lead) => isOpenLead(lead) && !lead.followUpAt).length}</strong><span>Unscheduled</span><small>Set a next action</small></button>
        </section>

        <section className="admin-leads-toolbar">
          <label className="admin-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, service, assignee or tag…" /></label>
          <div className="admin-leads-toolbar-actions">
            <select className="admin-quiet-select" aria-label="Filter by priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as "all" | LeadPriority)}><option value="all">All priorities</option><option value="urgent">Urgent</option><option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option></select>
            <button type="button" className="admin-quiet-button" onClick={() => void loadLeads()}>Refresh ↻</button>
            <button type="button" className="admin-quiet-button" onClick={exportCsv} disabled={!visibleLeads.length}>Export CSV ↓</button>
          </div>
        </section>

        <div className="admin-lead-workspace-controls">
          <div className="admin-lead-filters" role="group" aria-label="Filter inquiries">
            {(["all", "new", "contacted", "qualified", "won", "lost", "archived"] as Filter[]).map((value) => (
              <button key={value} type="button" className={filter === value ? "is-active" : ""} onClick={() => setFilter(value)}>{value === "all" ? "All inquiries" : STATUS_LABELS[value]}</button>
            ))}
          </div>
          <div className="admin-lead-view-toggle" role="group" aria-label="Lead display mode">
            <button type="button" className={view === "list" ? "is-active" : ""} onClick={() => setView("list")}>List view</button>
            <button type="button" className={view === "pipeline" ? "is-active" : ""} onClick={() => setView("pipeline")}>Pipeline view</button>
          </div>
        </div>

        {view === "pipeline" ? (
          <section className="admin-lead-pipeline-board" aria-label="Lead pipeline">
            {PIPELINE_STATUSES.map((columnStatus) => {
              const columnLeads = visibleLeads.filter((lead) => lead.status === columnStatus);
              return <div className="admin-lead-pipeline-column" key={columnStatus}>
                <header><strong>{STATUS_LABELS[columnStatus]}</strong><span>{columnLeads.length}</span></header>
                <div className="admin-lead-pipeline-cards">
                  {columnLeads.map((lead) => (
                    <button type="button" key={lead.id} className={`admin-lead-pipeline-card${selectedId === lead.id ? " is-active" : ""}`} onClick={() => selectLead(lead)}>
                      <span className={`admin-lead-priority is-${lead.priority || "normal"}`}>{PRIORITY_LABELS[lead.priority || "normal"]}</span>
                      <strong>{lead.name}</strong>
                      <small>{lead.service} · {formatDay(lead.createdAt.slice(0, 10))}</small>
                      {lead.assignedTo ? <small>Assigned: {lead.assignedTo}</small> : <small>Unassigned</small>}
                      {lead.followUpAt ? <span className={`admin-lead-due-badge is-${followUpBucket(lead.followUpAt)}`}>{followUpLabel(lead)}</span> : null}
                    </button>
                  ))}
                  {!columnLeads.length ? <p className="admin-lead-column-empty">No leads</p> : null}
                </div>
              </div>;
            })}
          </section>
        ) : null}

        <section className={`admin-leads-workspace${view === "pipeline" ? " is-pipeline-detail" : ""}`}>
          {view === "list" ? <div className="admin-lead-list-panel">
            <div className="admin-lead-list-heading"><strong>Inbox</strong><span>{visibleLeads.length} shown</span></div>
            {loading ? <div className="admin-empty">Loading inquiries…</div> : visibleLeads.length ? visibleLeads.map((lead) => (
              <button type="button" key={lead.id} className={`admin-lead-list-item${selectedId === lead.id ? " is-active" : ""}`} onClick={() => selectLead(lead)}>
                <span className={`admin-lead-status-dot is-${lead.status}`} />
                <span className="admin-lead-list-copy"><strong>{lead.name}</strong><small>{lead.service} · {formatDate(lead.createdAt)}</small><span>{lead.message}</span><span className="admin-lead-list-meta"><i className={`admin-lead-priority is-${lead.priority || "normal"}`}>{PRIORITY_LABELS[lead.priority || "normal"]}</i>{lead.followUpAt ? <i className={`admin-lead-due-badge is-${followUpBucket(lead.followUpAt)}`}>{followUpLabel(lead)}</i> : <i>No follow-up</i>}</span></span>
                <span className="admin-lead-list-arrow">›</span>
              </button>
            )) : <div className="admin-empty">No inquiries match this view yet.</div>}
            <p className="admin-storage-note">Inquiries are stored locally in <code>data/leads.json</code>. Include this file in your backups.</p>
          </div> : null}

          <div className="admin-lead-detail-panel">
            {selectedLead ? (
              <>
                <div className="admin-lead-detail-heading">
                  <div><span className="admin-section-kicker">INQUIRY DETAILS</span><h2>{selectedLead.name}</h2><p>{selectedLead.company || "Individual inquiry"} · {formatDate(selectedLead.createdAt)}</p></div>
                  <span className={`admin-lead-status-pill is-${selectedLead.status}`}>{STATUS_LABELS[selectedLead.status]}</span>
                </div>
                <div className="admin-lead-contact-grid">
                  <a href={`mailto:${selectedLead.email}?subject=${encodeURIComponent("Re: Your project inquiry")}`}><small>EMAIL</small><strong>{selectedLead.email}</strong></a>
                  {selectedLead.phone ? <a href={`tel:${selectedLead.phone.replace(/[^+0-9]/g, "")}`}><small>PHONE</small><strong>{selectedLead.phone}</strong></a> : null}
                  <div><small>SERVICE</small><strong>{selectedLead.service}</strong></div>
                  {selectedLead.budget ? <div><small>BUDGET</small><strong>{selectedLead.budget}</strong></div> : null}
                </div>
                <section className="admin-lead-message"><span className="admin-section-kicker">PROJECT BRIEF</span><p>{selectedLead.message}</p></section>

                <section className="admin-lead-followup-editor">
                  <div className="admin-section-kicker">PIPELINE & FOLLOW-UP PLAN</div>
                  <div className="admin-lead-followup-fields">
                    <label className="admin-field"><span>Pipeline status</span><select value={status} onChange={(event) => setStatus(event.target.value as LeadStatus)}>{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                    <label className="admin-field"><span>Priority</span><select value={priority} onChange={(event) => setPriority(event.target.value as LeadPriority)}>{Object.entries(PRIORITY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                    <label className="admin-field"><span>Assigned to</span><input value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)} maxLength={80} placeholder="Name / team member" /></label>
                    <label className="admin-field"><span>Follow-up date</span><input type="date" value={followUpAt} onChange={(event) => setFollowUpAt(event.target.value)} /></label>
                    <label className="admin-field admin-lead-followup-wide"><span>Next action</span><input value={nextAction} onChange={(event) => setNextAction(event.target.value)} maxLength={240} placeholder="e.g. Call to discuss scope and timeline" /></label>
                    <label className="admin-field admin-lead-followup-wide"><span>Tags <small>Comma-separated · up to 10</small></span><input value={tagsText} onChange={(event) => setTagsText(event.target.value)} maxLength={260} placeholder="e.g. urgent, referral, ecommerce" /></label>
                  </div>
                  {selectedLead.followUpAt ? <p className={`admin-lead-followup-current is-${followUpBucket(selectedLead.followUpAt)}`}>Saved follow-up: <strong>{followUpLabel(selectedLead)}</strong>{selectedLead.nextAction ? ` · ${selectedLead.nextAction}` : ""}</p> : <p className="admin-lead-followup-current">No follow-up is scheduled for this inquiry.</p>}
                </section>

                <section className="admin-lead-email-thread">
                  <div className="admin-section-kicker">OUTGOING EMAILS</div>
                  {selectedLead.emails?.length ? selectedLead.emails.slice().reverse().map((email) => (
                    <article className="admin-lead-email-item" key={email.id}>
                      <div><strong>{email.subject}</strong><time>{formatDate(email.sentAt)}</time></div>
                      <p>{email.body}</p>
                    </article>
                  )) : <p className="admin-email-empty-note">No replies have been sent from this inbox yet.</p>}
                </section>
                <section className="admin-lead-reply-panel">
                  <div className="admin-section-kicker">REPLY TO {selectedLead.email.toUpperCase()}</div>
                  <label className="admin-field"><span>Email subject</span><input value={replySubject} onChange={(event) => setReplySubject(event.target.value)} maxLength={180} /></label>
                  <label className="admin-field"><span>Message</span><textarea value={replyMessage} onChange={(event) => setReplyMessage(event.target.value)} rows={7} maxLength={12000} placeholder={`Hi ${selectedLead.name.split(" ")[0]},\n\nThank you for reaching out about your ${selectedLead.service.toLowerCase()} project…`} /></label>
                  <div className="admin-lead-reply-actions"><small>Sent through the SMTP account configured in Email settings.</small><button type="button" className="admin-primary-button" onClick={() => void sendReply()} disabled={sendingReply || !replyMessage.trim()}>{sendingReply ? "Sending email…" : "Send email reply"}<span>↗</span></button></div>
                </section>
                <div className="admin-lead-edit-grid">
                  <label className="admin-field"><span>Internal notes <small>Only visible to you</small></span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={5} placeholder="Meeting summary, project details, private context…" /></label>
                  <button type="button" className="admin-primary-button admin-save-button" onClick={() => void saveLead()} disabled={saving}>{saving ? "Saving…" : "Save lead & follow-up plan"}<span>↗</span></button>
                </div>
                <section className="admin-lead-history"><span className="admin-section-kicker">ACTIVITY & CONTACT HISTORY</span>{selectedLead.history.slice().reverse().map((event) => <div className="admin-lead-history-item" key={event.id}><span className={`admin-lead-history-dot is-${event.kind}`} /><div><strong>{event.summary}</strong><time>{formatDate(event.createdAt)}</time></div></div>)}</section>
              </>
            ) : <div className="admin-empty-editor">Select an inquiry to review its details.</div>}
          </div>
        </section>
      </div>
    </main>
  );
}
