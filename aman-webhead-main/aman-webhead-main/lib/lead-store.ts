import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const DATA_DIRECTORY = path.join(process.cwd(), "data");
const LEADS_FILE = path.join(DATA_DIRECTORY, "leads.json");
const MAX_LEADS = 2500;
let writeQueue: Promise<unknown> = Promise.resolve();

export type LeadStatus = "new" | "contacted" | "qualified" | "won" | "lost" | "archived";
export type LeadPriority = "low" | "normal" | "high" | "urgent";
export type LeadEventKind = "created" | "status" | "note" | "email" | "priority" | "assignment" | "follow_up" | "tags";

export interface LeadEmailRecord {
  id: string;
  direction: "outbound";
  subject: string;
  body: string;
  messageId: string;
  sentAt: string;
}

export interface LeadEvent {
  id: string;
  kind: LeadEventKind;
  summary: string;
  createdAt: string;
}

export interface LeadRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  budget: string;
  message: string;
  source: string;
  status: LeadStatus;
  priority: LeadPriority;
  assignedTo: string;
  followUpAt: string;
  nextAction: string;
  tags: string[];
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
  history: LeadEvent[];
  emails: LeadEmailRecord[];
}

function withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(operation, operation);
  writeQueue = result.then(() => undefined, () => undefined);
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, label: string, max: number, required = false): string {
  if (typeof value !== "string") {
    if (required) throw new Error(`${label} is required.`);
    return "";
  }
  const result = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (required && !result) throw new Error(`${label} is required.`);
  if (result.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return result;
}

function validateStatus(value: unknown): LeadStatus {
  if (value === "new" || value === "contacted" || value === "qualified" || value === "won" || value === "lost" || value === "archived") return value;
  throw new Error("Choose a valid inquiry status.");
}

function validatePriority(value: unknown): LeadPriority {
  if (value === undefined || value === null || value === "") return "normal";
  if (value === "low" || value === "normal" || value === "high" || value === "urgent") return value;
  throw new Error("Choose a valid priority.");
}

function cleanFollowUpDate(value: unknown): string {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") throw new Error("Choose a valid follow-up date.");
  const date = cleanText(value, "Follow-up date", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Choose a valid follow-up date.");
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new Error("Choose a valid follow-up date.");
  return date;
}

function cleanTags(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new Error("Tags must be a list.");
  if (value.length > 10) throw new Error("Use 10 tags or fewer for each inquiry.");
  const tags = value.map((tag) => {
    if (typeof tag !== "string") throw new Error("Each tag must be text.");
    return cleanText(tag, "Tag", 24);
  }).filter(Boolean);
  return [...new Set(tags.map((tag) => tag.toLowerCase()))].map((normalized) => tags.find((tag) => tag.toLowerCase() === normalized) ?? normalized);
}

function validateLead(value: unknown): LeadRecord {
  if (!isRecord(value)) throw new Error("The inquiry record is invalid.");
  const name = cleanText(value.name, "Name", 100, true);
  const email = cleanText(value.email, "Email", 180, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  const historyInput = Array.isArray(value.history) ? value.history : [];
  const history: LeadEvent[] = historyInput.filter(isRecord).slice(-100).map((item) => ({
    id: cleanText(item.id, "History event ID", 80, true),
    kind: item.kind === "created" || item.kind === "status" || item.kind === "note" || item.kind === "email" || item.kind === "priority" || item.kind === "assignment" || item.kind === "follow_up" || item.kind === "tags" ? item.kind : "note",
    summary: cleanText(item.summary, "History summary", 240, true),
    createdAt: cleanText(item.createdAt, "History timestamp", 40, true),
  }));
  const emailsInput = Array.isArray(value.emails) ? value.emails : [];
  const emails: LeadEmailRecord[] = emailsInput.filter(isRecord).slice(-100).map((item) => ({
    id: cleanText(item.id, "Email record ID", 80, true),
    direction: "outbound",
    subject: cleanText(item.subject, "Email subject", 180, true),
    body: cleanText(item.body, "Email body", 12000, true),
    messageId: cleanText(item.messageId, "Email message ID", 240),
    sentAt: cleanText(item.sentAt, "Email sent timestamp", 40, true),
  }));
  return {
    id: cleanText(value.id, "Inquiry ID", 80, true),
    name,
    email,
    phone: cleanText(value.phone, "Phone", 40),
    company: cleanText(value.company, "Company", 140),
    service: cleanText(value.service, "Service", 120, true),
    budget: cleanText(value.budget, "Budget", 80),
    message: cleanText(value.message, "Message", 3000, true),
    source: cleanText(value.source, "Source", 80) || "portfolio-contact-form",
    status: validateStatus(value.status),
    priority: validatePriority(value.priority),
    assignedTo: cleanText(value.assignedTo, "Assignee", 80),
    followUpAt: cleanFollowUpDate(value.followUpAt),
    nextAction: cleanText(value.nextAction, "Next action", 240),
    tags: cleanTags(value.tags),
    internalNotes: cleanText(value.internalNotes, "Internal notes", 5000),
    createdAt: cleanText(value.createdAt, "Created timestamp", 40, true),
    updatedAt: cleanText(value.updatedAt, "Updated timestamp", 40, true),
    history,
    emails,
  };
}

async function ensureDataDirectory() {
  await mkdir(DATA_DIRECTORY, { recursive: true });
}

async function writeLeadsAtomically(leads: LeadRecord[]) {
  await ensureDataDirectory();
  const temporary = `${LEADS_FILE}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(temporary, `${JSON.stringify(leads, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
  await rename(temporary, LEADS_FILE);
}

export async function readLeads(): Promise<LeadRecord[]> {
  await ensureDataDirectory();
  try {
    const raw = await readFile(LEADS_FILE, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("The lead inbox file is not a valid list.");
    return parsed.map(validateLead).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await writeFile(LEADS_FILE, "[]\n", { encoding: "utf8", flag: "wx" }).catch(async (writeError) => {
      if ((writeError as NodeJS.ErrnoException).code !== "EEXIST") throw writeError;
    });
    return [];
  }
}

export async function createLead(input: unknown): Promise<LeadRecord> {
  return withWriteLock(async () => {
    if (!isRecord(input)) throw new Error("The inquiry submission is invalid.");
    const name = cleanText(input.name, "Name", 100, true);
    const email = cleanText(input.email, "Email", 180, true).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
    const message = cleanText(input.message, "Message", 3000, true);
    if (message.length < 20) throw new Error("Please add a little more detail (at least 20 characters).");
    const leads = await readLeads();
    if (leads.length >= MAX_LEADS) throw new Error("The inquiry inbox is full. Please contact the site owner directly by email.");
    const now = new Date().toISOString();
    const lead: LeadRecord = {
      id: randomUUID(),
      name,
      email,
      phone: cleanText(input.phone, "Phone", 40),
      company: cleanText(input.company, "Company", 140),
      service: cleanText(input.service, "Service", 120, true),
      budget: cleanText(input.budget, "Budget", 80),
      message,
      source: "portfolio-contact-form",
      status: "new",
      priority: "normal",
      assignedTo: "",
      followUpAt: "",
      nextAction: "",
      tags: [],
      internalNotes: "",
      createdAt: now,
      updatedAt: now,
      history: [{ id: randomUUID(), kind: "created", summary: "Inquiry received from the portfolio contact form.", createdAt: now }],
      emails: [],
    };
    await writeLeadsAtomically([lead, ...leads]);
    return lead;
  });
}

export async function updateLead(idInput: unknown, patchInput: unknown): Promise<LeadRecord> {
  return withWriteLock(async () => {
    const id = cleanText(idInput, "Inquiry ID", 80, true);
    if (!isRecord(patchInput)) throw new Error("The inquiry update is invalid.");
    const leads = await readLeads();
    const index = leads.findIndex((lead) => lead.id === id);
    if (index < 0) throw new Error("That inquiry could not be found.");
    const current = leads[index];

    const nextStatus = patchInput.status === undefined ? current.status : validateStatus(patchInput.status);
    const nextNotes = patchInput.internalNotes === undefined ? current.internalNotes : cleanText(patchInput.internalNotes, "Internal notes", 5000);
    const nextPriority = patchInput.priority === undefined ? current.priority : validatePriority(patchInput.priority);
    const nextAssignedTo = patchInput.assignedTo === undefined ? current.assignedTo : cleanText(patchInput.assignedTo, "Assignee", 80);
    const nextFollowUpAt = patchInput.followUpAt === undefined ? current.followUpAt : cleanFollowUpDate(patchInput.followUpAt);
    const nextAction = patchInput.nextAction === undefined ? current.nextAction : cleanText(patchInput.nextAction, "Next action", 240);
    const nextTags = patchInput.tags === undefined ? current.tags : cleanTags(patchInput.tags);

    const now = new Date().toISOString();
    const history = [...current.history];
    if (nextStatus !== current.status) history.push({ id: randomUUID(), kind: "status", summary: `Status changed from ${current.status} to ${nextStatus}.`, createdAt: now });
    if (nextNotes !== current.internalNotes) history.push({ id: randomUUID(), kind: "note", summary: nextNotes ? "Internal notes updated." : "Internal notes cleared.", createdAt: now });
    if (nextPriority !== current.priority) history.push({ id: randomUUID(), kind: "priority", summary: `Priority changed from ${current.priority} to ${nextPriority}.`, createdAt: now });
    if (nextAssignedTo !== current.assignedTo) history.push({ id: randomUUID(), kind: "assignment", summary: nextAssignedTo ? `Assigned to ${nextAssignedTo}.` : "Inquiry unassigned.", createdAt: now });
    if (nextFollowUpAt !== current.followUpAt || nextAction !== current.nextAction) {
      const dateLabel = nextFollowUpAt ? ` for ${nextFollowUpAt}` : "";
      const actionLabel = nextAction ? ` Next action: ${nextAction}` : "";
      history.push({ id: randomUUID(), kind: "follow_up", summary: `${nextFollowUpAt ? "Follow-up scheduled" : "Follow-up cleared"}${dateLabel}.${actionLabel}`.slice(0, 240), createdAt: now });
    }
    if (JSON.stringify(nextTags) !== JSON.stringify(current.tags)) history.push({ id: randomUUID(), kind: "tags", summary: nextTags.length ? `Tags updated: ${nextTags.join(", ")}.` : "Tags cleared.", createdAt: now });

    const updated: LeadRecord = {
      ...current,
      status: nextStatus,
      internalNotes: nextNotes,
      priority: nextPriority,
      assignedTo: nextAssignedTo,
      followUpAt: nextFollowUpAt,
      nextAction,
      tags: nextTags,
      updatedAt: now,
      history: history.slice(-100),
    };
    const next = [...leads];
    next[index] = updated;
    await writeLeadsAtomically(next);
    return updated;
  });
}


export async function recordLeadEmail(
  idInput: unknown,
  input: { subject: unknown; body: unknown; messageId: unknown; sentAt: unknown },
): Promise<LeadRecord> {
  return withWriteLock(async () => {
    const id = cleanText(idInput, "Inquiry ID", 80, true);
    const leads = await readLeads();
    const index = leads.findIndex((lead) => lead.id === id);
    if (index < 0) throw new Error("That inquiry could not be found.");
    const current = leads[index];
    const subject = cleanText(input.subject, "Email subject", 180, true);
    const body = cleanText(input.body, "Email body", 12000, true);
    const messageId = cleanText(input.messageId, "Email message ID", 240);
    const sentAt = cleanText(input.sentAt, "Email sent timestamp", 40, true);
    const emails: LeadEmailRecord[] = [...(current.emails || []), {
      id: randomUUID(), direction: "outbound" as const, subject, body, messageId, sentAt,
    }].slice(-100);
    const history = [...current.history, {
      id: randomUUID(), kind: "email" as const,
      summary: `Email sent to ${current.email}: ${subject}`.slice(0, 240),
      createdAt: sentAt,
    }].slice(-100);
    const updated: LeadRecord = { ...current, emails, history, updatedAt: sentAt };
    const next = [...leads];
    next[index] = updated;
    await writeLeadsAtomically(next);
    return updated;
  });
}
