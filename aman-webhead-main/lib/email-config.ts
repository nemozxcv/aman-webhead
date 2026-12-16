export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromAddress: string;
  fromName: string;
  notificationTo: string;
  replyTo: string;
}

export interface EmailConfigStatus {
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
}

function cleanEnv(name: string): string {
  return (process.env[name] || "").trim();
}

function validEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(value);
}

function parseFrom(value: string, fallbackName: string): { address: string; name: string } | null {
  const normalized = value.replace(/[\r\n\u0000]/g, "").trim();
  const match = normalized.match(/^(.*?)\s*<([^<>]+)>$/);
  const address = (match?.[2] || normalized).trim();
  if (!validEmail(address)) return null;
  const name = (match?.[1] || fallbackName).replace(/^"|"$/g, "").trim().slice(0, 100) || fallbackName;
  return { address, name };
}

export function getSmtpConfig(): SmtpConfig | null {
  const host = cleanEnv("SMTP_HOST");
  const portValue = cleanEnv("SMTP_PORT");
  const port = portValue ? Number(portValue) : 465;
  const secureValue = cleanEnv("SMTP_SECURE").toLowerCase();
  const secure = secureValue ? secureValue === "true" : port === 465;
  const username = cleanEnv("SMTP_USER");
  const password = process.env.SMTP_PASSWORD || "";
  const fromName = cleanEnv("SMTP_FROM_NAME") || "AmanWebHead";
  const parsedFrom = parseFrom(cleanEnv("SMTP_FROM") || username, fromName);
  const notificationTo = cleanEnv("SMTP_NOTIFICATION_TO");
  const replyToInput = cleanEnv("SMTP_REPLY_TO");
  const replyTo = replyToInput || parsedFrom?.address || "";

  if (
    !host || !/^[a-zA-Z0-9.-]+$/.test(host) ||
    !Number.isInteger(port) || port < 1 || port > 65535 ||
    !username || !password || !parsedFrom ||
    !validEmail(replyTo) ||
    (notificationTo && !validEmail(notificationTo))
  ) return null;

  return {
    host,
    port: Number.isInteger(port) && port >= 1 && port <= 65535 ? port : 0,
    secure,
    username,
    password,
    fromAddress: parsedFrom.address,
    fromName: parsedFrom.name,
    notificationTo,
    replyTo,
  };
}

export function getEmailConfigStatus(): EmailConfigStatus {
  const host = cleanEnv("SMTP_HOST");
  const portValue = cleanEnv("SMTP_PORT");
  const port = portValue ? Number(portValue) : 465;
  const secureValue = cleanEnv("SMTP_SECURE").toLowerCase();
  const secure = secureValue ? secureValue === "true" : port === 465;
  const username = cleanEnv("SMTP_USER");
  const fromName = cleanEnv("SMTP_FROM_NAME") || "AmanWebHead";
  const parsedFrom = parseFrom(cleanEnv("SMTP_FROM") || username, fromName);
  const notificationTo = cleanEnv("SMTP_NOTIFICATION_TO");
  const replyToInput = cleanEnv("SMTP_REPLY_TO");
  const missing: string[] = [];
  if (!host || !/^[a-zA-Z0-9.-]+$/.test(host)) missing.push("SMTP_HOST");
  if (!Number.isInteger(port) || port < 1 || port > 65535) missing.push("SMTP_PORT");
  if (!username) missing.push("SMTP_USER");
  if (!process.env.SMTP_PASSWORD) missing.push("SMTP_PASSWORD");
  if (!parsedFrom) missing.push("SMTP_FROM");
  if (!notificationTo || !validEmail(notificationTo)) missing.push("SMTP_NOTIFICATION_TO");
  if (replyToInput && !validEmail(replyToInput)) missing.push("SMTP_REPLY_TO (valid email required)");

  const configured = Boolean(host && /^[a-zA-Z0-9.-]+$/.test(host) && Number.isInteger(port) && port >= 1 && port <= 65535 && username && process.env.SMTP_PASSWORD && parsedFrom && (!replyToInput || validEmail(replyToInput)));
  return {
    configured,
    notificationReady: configured && Boolean(notificationTo && validEmail(notificationTo)),
    host: host || "Not configured",
    port: Number.isInteger(port) && port >= 1 && port <= 65535 ? port : 0,
    secure,
    fromAddress: parsedFrom?.address || "Not configured",
    fromName: parsedFrom?.name || fromName,
    notificationTo: notificationTo && validEmail(notificationTo) ? notificationTo : "Not configured",
    missing,
    transport: "SMTP",
  };
}

export function getSmtpConfigOrThrow(requireNotification = false): SmtpConfig {
  const config = getSmtpConfig();
  if (!config) throw new Error("SMTP is not fully configured. Check SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD and SMTP_FROM in .env.local, then restart Next.js.");
  if (requireNotification && !config.notificationTo) throw new Error("Set SMTP_NOTIFICATION_TO in .env.local to receive new-inquiry notifications.");
  return config;
}

