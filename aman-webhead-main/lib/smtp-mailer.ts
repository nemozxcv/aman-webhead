import { randomUUID } from "node:crypto";
import { isIP, connect as netConnect, type Socket } from "node:net";
import { connect as tlsConnect, type TLSSocket } from "node:tls";
import { getSmtpConfigOrThrow, type SmtpConfig } from "@/lib/email-config";
import type { LeadRecord } from "@/lib/lead-store";

type SmtpSocket = Socket | TLSSocket;
type SmtpReply = { code: number; text: string };

class SmtpChannel {
  private buffer = "";
  private responseLines: string[] = [];
  private responses: SmtpReply[] = [];
  private waiters: Array<{ resolve: (reply: SmtpReply) => void; reject: (error: Error) => void; timer: NodeJS.Timeout }> = [];
  private disposed = false;
  private readonly onData = (chunk: Buffer) => this.consume(chunk.toString("utf8"));
  private readonly onError = (error: Error) => this.rejectWaiters(error);
  private readonly onClose = () => this.rejectWaiters(new Error("The SMTP server closed the connection."));

  constructor(readonly socket: SmtpSocket) {
    socket.setTimeout(20_000, () => socket.destroy(new Error("SMTP connection timed out after 20 seconds.")));
    socket.on("data", this.onData);
    socket.on("error", this.onError);
    socket.on("close", this.onClose);
  }

  private consume(chunk: string) {
    this.buffer += chunk;
    let newline = this.buffer.indexOf("\n");
    while (newline >= 0) {
      const line = this.buffer.slice(0, newline).replace(/\r$/, "");
      this.buffer = this.buffer.slice(newline + 1);
      if (line) this.responseLines.push(line);
      if (/^\d{3} /.test(line)) {
        const code = Number(line.slice(0, 3));
        const reply = { code, text: this.responseLines.join("\n") };
        this.responseLines = [];
        const waiter = this.waiters.shift();
        if (waiter) {
          clearTimeout(waiter.timer);
          waiter.resolve(reply);
        } else this.responses.push(reply);
      }
      newline = this.buffer.indexOf("\n");
    }
  }

  private rejectWaiters(error: Error) {
    while (this.waiters.length) {
      const waiter = this.waiters.shift();
      if (waiter) {
        clearTimeout(waiter.timer);
        waiter.reject(error);
      }
    }
  }

  waitReply(timeoutMs = 15_000): Promise<SmtpReply> {
    const queued = this.responses.shift();
    if (queued) return Promise.resolve(queued);
    if (this.disposed) return Promise.reject(new Error("The SMTP connection is no longer available."));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const index = this.waiters.findIndex((item) => item.resolve === resolve);
        if (index >= 0) this.waiters.splice(index, 1);
        reject(new Error("The SMTP server did not respond in time."));
      }, timeoutMs);
      this.waiters.push({ resolve, reject, timer });
    });
  }

  async expect(code: number, command?: string): Promise<SmtpReply> {
    const reply = await this.waitReply();
    if (reply.code !== code) {
      const label = command ? ` after ${command}` : "";
      throw new Error(`SMTP server returned ${reply.code}${label}: ${reply.text.slice(0, 500)}`);
    }
    return reply;
  }

  async command(value: string, expectedCodes: number | number[]): Promise<SmtpReply> {
    if (/[\r\n]/.test(value)) throw new Error("Invalid SMTP command.");
    this.socket.write(`${value}\r\n`);
    const reply = await this.waitReply();
    const expected = Array.isArray(expectedCodes) ? expectedCodes : [expectedCodes];
    if (!expected.includes(reply.code)) throw new Error(`SMTP server returned ${reply.code} for ${value.split(" ")[0]}: ${reply.text.slice(0, 500)}`);
    return reply;
  }

  async data(value: string): Promise<SmtpReply> {
    this.socket.write(value);
    const reply = await this.waitReply();
    if (reply.code !== 250) throw new Error(`SMTP server rejected the email: ${reply.text.slice(0, 500)}`);
    return reply;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.socket.off("data", this.onData);
    this.socket.off("error", this.onError);
    this.socket.off("close", this.onClose);
    this.rejectWaiters(new Error("SMTP channel closed."));
  }
}

function tlsOptions(host: string) {
  return { servername: isIP(host) ? undefined : host, rejectUnauthorized: true };
}

function connectTcp(host: string, port: number): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = netConnect({ host, port });
    const onError = (error: Error) => { socket.off("connect", onConnect); reject(error); };
    const onConnect = () => { socket.off("error", onError); resolve(socket); };
    socket.once("error", onError);
    socket.once("connect", onConnect);
  });
}

function connectTls(host: string, port: number): Promise<TLSSocket> {
  return new Promise((resolve, reject) => {
    const socket = tlsConnect({ host, port, ...tlsOptions(host) });
    const onError = (error: Error) => { socket.off("secureConnect", onConnect); reject(error); };
    const onConnect = () => { socket.off("error", onError); resolve(socket); };
    socket.once("error", onError);
    socket.once("secureConnect", onConnect);
  });
}

function upgradeTls(socket: Socket, host: string): Promise<TLSSocket> {
  return new Promise((resolve, reject) => {
    const secureSocket = tlsConnect({ socket, ...tlsOptions(host) });
    const onError = (error: Error) => { secureSocket.off("secureConnect", onConnect); reject(error); };
    const onConnect = () => { secureSocket.off("error", onError); resolve(secureSocket); };
    secureSocket.once("error", onError);
    secureSocket.once("secureConnect", onConnect);
  });
}

function cleanHeader(value: string, label: string, max: number): string {
  const cleaned = value.replace(/[\r\n\u0000-\u001f\u007f]/g, " ").trim();
  if (!cleaned || cleaned.length > max) throw new Error(`${label} is required and must be ${max} characters or fewer.`);
  return cleaned;
}

function encodeHeader(value: string): string {
  if (/^[\x20-\x7e]*$/.test(value)) return value;
  return `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

function mailbox(value: string): string {
  const cleaned = cleanHeader(value, "Email address", 254);
  if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(cleaned)) throw new Error("A valid email address is required.");
  return `<${cleaned}>`;
}

function buildMessage(config: SmtpConfig, to: string, subjectInput: string, bodyInput: string, replyTo?: string) {
  const subject = cleanHeader(subjectInput, "Email subject", 180);
  const body = bodyInput.replace(/\r\n?/g, "\n").trim();
  if (!body) throw new Error("Email message is required.");
  if (body.length > 12_000) throw new Error("Email message must be 12,000 characters or fewer.");
  const recipient = mailbox(to);
  const sender = mailbox(config.fromAddress);
  const reply = mailbox(replyTo || config.replyTo);
  const messageId = `<${randomUUID()}@${config.host.replace(/[^a-zA-Z0-9.-]/g, "-")}>`;
  const encodedBody = Buffer.from(body, "utf8").toString("base64").match(/.{1,76}/g)?.join("\r\n") || "";
  const headers = [
    `From: ${encodeHeader(config.fromName)} ${sender}`,
    `To: ${recipient}`,
    `Reply-To: ${reply}`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: ${messageId}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
  ];
  const data = `${headers.join("\r\n")}\r\n\r\n${encodedBody}\r\n.\r\n`;
  return { data, messageId, subject, body };
}

async function sendSmtpMessage(to: string, subject: string, body: string, replyTo?: string) {
  const config = getSmtpConfigOrThrow();
  let socket: SmtpSocket | null = null;
  let channel: SmtpChannel | null = null;
  try {
    socket = config.secure ? await connectTls(config.host, config.port) : await connectTcp(config.host, config.port);
    channel = new SmtpChannel(socket);
    await channel.expect(220);
    const hello = "EHLO localhost";
    await channel.command(hello, 250);

    if (!config.secure) {
      await channel.command("STARTTLS", 220);
      channel.dispose();
      const secureSocket = await upgradeTls(socket as Socket, config.host);
      socket = secureSocket;
      channel = new SmtpChannel(secureSocket);
      await channel.command(hello, 250);
    }

    await channel.command("AUTH LOGIN", 334);
    await channel.command(Buffer.from(config.username, "utf8").toString("base64"), 334);
    await channel.command(Buffer.from(config.password, "utf8").toString("base64"), 235);
    await channel.command(`MAIL FROM:${mailbox(config.fromAddress)}`, 250);
    await channel.command(`RCPT TO:${mailbox(to)}`, [250, 251]);
    await channel.command("DATA", 354);

    const message = buildMessage(config, to, subject, body, replyTo);
    await channel.data(message.data);
    return { messageId: message.messageId, sentAt: new Date().toISOString(), subject: message.subject, body: message.body };
  } catch (error) {
    socket?.destroy();
    throw error instanceof Error ? error : new Error("SMTP delivery failed.");
  } finally {
    if (channel && socket && !socket.destroyed) {
      channel.dispose();
      socket.end("QUIT\r\n");
    }
  }
}

export async function sendInquiryNotification(lead: LeadRecord) {
  const config = getSmtpConfigOrThrow(true);
  const body = [
    `A new project inquiry was submitted through your portfolio website.`,
    "",
    `Name: ${lead.name}`,
    `Email: ${lead.email}`,
    `Phone: ${lead.phone || "Not provided"}`,
    `Company: ${lead.company || "Not provided"}`,
    `Service: ${lead.service}`,
    `Budget: ${lead.budget || "Not provided"}`,
    "",
    "Project brief:",
    lead.message,
    "",
    `Inquiry ID: ${lead.id}`,
    "Open the admin inbox to review and respond.",
  ].join("\n");
  return sendSmtpMessage(config.notificationTo, `New portfolio inquiry — ${lead.name}`, body, lead.email);
}

export async function sendLeadReply(lead: LeadRecord, subjectInput: unknown, bodyInput: unknown) {
  if (typeof subjectInput !== "string" || typeof bodyInput !== "string") throw new Error("Enter an email subject and message.");
  return sendSmtpMessage(lead.email, subjectInput, bodyInput, undefined);
}

export async function sendConfigurationTestEmail() {
  const config = getSmtpConfigOrThrow(true);
  const sent = await sendSmtpMessage(
    config.notificationTo,
    "AmanWebHead SMTP test email",
    "Your AmanWebHead portfolio SMTP settings are working. New inquiry notifications can now be delivered to this inbox.",
  );
  return { sentAt: sent.sentAt, messageId: sent.messageId, to: config.notificationTo };
}
