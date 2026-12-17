import { NextRequest, NextResponse } from "next/server";
import { createLead } from "@/lib/lead-store";
import { getEmailConfigStatus } from "@/lib/email-config";
import { sendInquiryNotification } from "@/lib/smtp-mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_SUBMISSIONS_PER_WINDOW = 5;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function clientKey(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "local-client";
}

function isRateLimited(request: NextRequest) {
  const now = Date.now();
  const key = clientKey(request);
  const current = rateBuckets.get(key);
  if (!current || current.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    if (rateBuckets.size > 1000) {
      for (const [bucketKey, bucket] of rateBuckets) if (bucket.resetAt <= now) rateBuckets.delete(bucketKey);
    }
    return false;
  }
  current.count += 1;
  return current.count > MAX_SUBMISSIONS_PER_WINDOW;
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 16 * 1024) {
    return NextResponse.json({ error: "The inquiry is too large. Please shorten your project brief and try again." }, { status: 413 });
  }
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return NextResponse.json({ error: "This inquiry form only accepts submissions from this website." }, { status: 403 });
    } catch {
      return NextResponse.json({ error: "The inquiry request origin is invalid." }, { status: 403 });
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The inquiry could not be read. Please try again." }, { status: 400 });
  }

  if (typeof body === "object" && body !== null && "website" in body && typeof (body as { website?: unknown }).website === "string" && (body as { website: string }).website.trim()) {
    return NextResponse.json({ submitted: true, message: "Thank you. Your inquiry has been received." }, { status: 200 });
  }

  if (isRateLimited(request)) {
    return NextResponse.json({ error: "Too many submissions from this connection. Please try again in a little while." }, {
      status: 429,
      headers: { "Retry-After": String(Math.ceil(WINDOW_MS / 1000)), "Cache-Control": "no-store" },
    });
  }

  try {
    const lead = await createLead(body);
    if (getEmailConfigStatus().notificationReady) {
      try {
        await sendInquiryNotification(lead);
      } catch (emailError) {
        // The inquiry is already safely stored. Email delivery must never make the visitor resubmit it.
        console.error(`[AmanWebHead] Notification email failed for lead ${lead.id}:`, emailError);
      }
    }
    return NextResponse.json({ submitted: true, message: "Thank you. Your inquiry has been received. I'll review it and get back to you." }, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Your inquiry could not be saved. Please try again." }, {
      status: 400,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
