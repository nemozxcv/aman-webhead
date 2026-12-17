import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE_NAME = "amanwebhead_admin";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

function requiredAdminConfig() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const encodedPassword = process.env.ADMIN_PASSWORD_BASE64;
  const password = encodedPassword
    ? Buffer.from(encodedPassword, "base64").toString("utf8")
    : process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!username || !password || !secret || secret.length < 32) {
    throw new Error(
      "Admin authentication is not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD_BASE64 (or ADMIN_PASSWORD) and ADMIN_SESSION_SECRET in .env.local.",
    );
  }

  return { username, password, secret };
}

function constantTimeEqual(left: string, right: string) {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

export function verifyAdminCredentials(username: string, password: string) {
  const config = requiredAdminConfig();
  return (
    constantTimeEqual(username.trim(), config.username) &&
    constantTimeEqual(password, config.password)
  );
}

export function createAdminSessionToken() {
  const { username, secret } = requiredAdminConfig();
  const expiresAt = Date.now() + ADMIN_SESSION_MAX_AGE * 1000;
  const payload = Buffer.from(`${username}:${expiresAt}`).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAdminSessionToken(token?: string | null) {
  if (!token) return false;

  try {
    const { username, secret } = requiredAdminConfig();
    const [payload, suppliedSignature, extra] = token.split(".");
    if (!payload || !suppliedSignature || extra) return false;

    const expectedSignature = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");
    if (!constantTimeEqual(suppliedSignature, expectedSignature)) return false;

    const decoded = Buffer.from(payload, "base64url").toString("utf8");
    const separator = decoded.lastIndexOf(":");
    if (separator < 1) return false;

    const tokenUsername = decoded.slice(0, separator);
    const expiresAt = Number(decoded.slice(separator + 1));
    return tokenUsername === username && Number.isFinite(expiresAt) && expiresAt > Date.now();
  } catch {
    return false;
  }
}

export function isAdminAuthConfigured() {
  try {
    requiredAdminConfig();
    return true;
  } catch {
    return false;
  }
}
