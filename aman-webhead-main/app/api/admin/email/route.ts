import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/admin-auth";
import { getEmailConfigStatus } from "@/lib/email-config";
import { sendConfigurationTestEmail } from "@/lib/smtp-mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  }
  return NextResponse.json({ email: getEmailConfigStatus() }, {
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Your admin session has expired. Please sign in again." }, { status: 401 });
  }
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "The email test request is invalid." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || (body as { action?: unknown }).action !== "test") {
    return NextResponse.json({ error: "Choose a valid email action." }, { status: 400 });
  }
  try {
    const result = await sendConfigurationTestEmail();
    return NextResponse.json({ sent: true, result }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "The test email could not be sent." }, { status: 502 });
  }
}
