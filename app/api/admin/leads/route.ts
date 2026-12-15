import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { readLeads, updateLead, recordLeadEmail } from "@/lib/lead-store";
import { sendLeadReply } from "@/lib/smtp-mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function indiaDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function authorized(request: NextRequest) {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  try {
    const leads = await readLeads();
    const todayKey = indiaDateKey();
    const openLeads = leads.filter((lead) => !["won", "lost", "archived"].includes(lead.status));
    return NextResponse.json({
      leads,
      counts: {
        total: leads.length,
        new: leads.filter((lead) => lead.status === "new").length,
        active: leads.filter((lead) => lead.status === "contacted" || lead.status === "qualified").length,
        won: leads.filter((lead) => lead.status === "won").length,
        archived: leads.filter((lead) => lead.status === "archived" || lead.status === "lost").length,
      },
      followUps: {
        overdue: openLeads.filter((lead) => lead.followUpAt && lead.followUpAt < todayKey).length,
        dueToday: openLeads.filter((lead) => lead.followUpAt && lead.followUpAt === todayKey).length,
        upcoming: openLeads.filter((lead) => lead.followUpAt && lead.followUpAt > todayKey).length,
        unscheduled: openLeads.filter((lead) => !lead.followUpAt).length,
      },
    }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load the inquiry inbox." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "The inquiry update is invalid JSON." }, { status: 400 }); }
  try {
    const record = body as {
      id?: unknown; status?: unknown; internalNotes?: unknown; priority?: unknown;
      assignedTo?: unknown; followUpAt?: unknown; nextAction?: unknown; tags?: unknown;
    };
    const lead = await updateLead(record?.id, {
      status: record?.status,
      internalNotes: record?.internalNotes,
      priority: record?.priority,
      assignedTo: record?.assignedTo,
      followUpAt: record?.followUpAt,
      nextAction: record?.nextAction,
      tags: record?.tags,
    });
    return NextResponse.json({ saved: true, lead }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update this inquiry." }, { status: 400 });
  }
}


export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "The email reply request is invalid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Enter an email subject and message." }, { status: 400 });
  }
  const values = body as { action?: unknown; id?: unknown; subject?: unknown; message?: unknown };
  if (values.action !== "reply") return NextResponse.json({ error: "Choose a valid lead action." }, { status: 400 });
  try {
    const lead = (await readLeads()).find((item) => item.id === values.id);
    if (!lead) return NextResponse.json({ error: "That inquiry could not be found." }, { status: 404 });
    const sent = await sendLeadReply(lead, values.subject, values.message);
    const updated = await recordLeadEmail(lead.id, {
      subject: sent.subject,
      body: sent.body,
      messageId: sent.messageId,
      sentAt: sent.sentAt,
    });
    return NextResponse.json({ sent: true, lead: updated }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "The email could not be sent." }, { status: 502 });
  }
}
