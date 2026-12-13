"use server";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { headers } from "next/headers";
import { Resend } from "resend";

export type ContactState = {
  status: "idle" | "success" | "error";
  message: string;
  field?: "name" | "email" | "message" | "form";
  /** Echoed back on error so the form keeps what the visitor typed. */
  values: { name: string; email: string; message: string };
};

const EMPTY = { name: "", email: "", message: "" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_EMAIL_MAX = 3;
const RATE_LIMIT_WINDOW = "15 m";

type ContactLimiters = {
  ip: Ratelimit;
  ipEmail: Ratelimit;
};

let limiters: ContactLimiters | null = null;
let warnedAboutMissingLimiter = false;
let cachedResend: { apiKey: string; client: Resend } | null = null;

function field(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function firstCsvToken(value: string | null): string {
  if (!value) return "";
  const comma = value.indexOf(",");
  return (comma === -1 ? value : value.slice(0, comma)).trim();
}

function clientIp(requestHeaders: Headers) {
  return (
    firstCsvToken(requestHeaders.get("x-vercel-forwarded-for")) ||
    requestHeaders.get("x-real-ip")?.trim() ||
    firstCsvToken(requestHeaders.get("x-forwarded-for")) ||
    "unknown"
  );
}

function getResend(apiKey: string) {
  if (cachedResend?.apiKey === apiKey) return cachedResend.client;
  const client = new Resend(apiKey);
  cachedResend = { apiKey, client };
  return client;
}

function retryAfter(reset: number) {
  return Math.max(1, Math.ceil((reset - Date.now()) / 60_000));
}

function getLimiters() {
  if (limiters) return limiters;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) return null;

  const redis = new Redis({ url, token });
  limiters = {
    ip: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(RATE_LIMIT_MAX, RATE_LIMIT_WINDOW),
      prefix: "contact:ip",
    }),
    ipEmail: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(RATE_LIMIT_EMAIL_MAX, RATE_LIMIT_WINDOW),
      prefix: "contact:ip-email",
    }),
  };
  return limiters;
}

async function checkRateLimit(ip: string, email: string) {
  const configuredLimiters = getLimiters();

  if (!configuredLimiters) {
    if (!warnedAboutMissingLimiter) {
      warnedAboutMissingLimiter = true;
      console.warn(
        "[contact] Upstash is not configured; rate limiting is disabled. " +
          "Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to enable it.",
      );
    }
    return { allowed: true as const };
  }

  const [ipResult, ipEmailResult] = await Promise.all([
    configuredLimiters.ip.limit(ip),
    configuredLimiters.ipEmail.limit(`${ip}:${email.toLowerCase()}`),
  ]);
  const blockedResult = !ipResult.success
    ? ipResult
    : !ipEmailResult.success
      ? ipEmailResult
      : null;

  return blockedResult
    ? { allowed: false as const, reset: blockedResult.reset }
    : { allowed: true as const };
}

export async function sendMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // Honeypot: check before reading/trimming other fields so bots do minimal work.
  if (field(formData, "website")) {
    return { status: "success", message: "Message sent.", values: EMPTY };
  }

  const values = {
    name: field(formData, "name"),
    email: field(formData, "email"),
    message: field(formData, "message"),
  };

  if (!values.name || !values.email || !values.message) {
    return {
      status: "error",
      message: "Fill in your name, email and message.",
      field: "form",
      values,
    };
  }
  // Check length limits before regex validation to guarantee O(1) bounded work.
  if (
    values.name.length > 100 ||
    values.email.length > 200 ||
    values.message.length > 5000
  ) {
    return {
      status: "error",
      message: "Your message is too long. Shorten it and try again.",
      field:
        values.name.length > 100
          ? "name"
          : values.email.length > 200
            ? "email"
            : "message",
      values,
    };
  }
  if (!EMAIL_RE.test(values.email)) {
    return {
      status: "error",
      message: "That email address doesn't look right. Check it and try again.",
      field: "email",
      values,
    };
  }

  let rateLimit;
  try {
    rateLimit = await checkRateLimit(clientIp(await headers()), values.email);
  } catch (err) {
    console.error("[contact] rate limiter failed:", err);
    return {
      status: "error",
      message: "The form is temporarily unavailable. Please try again later.",
      field: "form",
      values,
    };
  }

  if (!rateLimit.allowed) {
    const minutes = retryAfter(rateLimit.reset);
    return {
      status: "error",
      message: `Too many messages. Please try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      field: "form",
      values,
    };
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.error("[contact] RESEND_API_KEY is not set");
    return {
      status: "error",
      message:
        "The form isn't set up yet. Email me directly at the address on this page.",
      field: "form",
      values,
    };
  }

  const to = process.env.CONTACT_TO_EMAIL?.trim() || "hello@shajin.me";
  const from =
    process.env.CONTACT_FROM_EMAIL?.trim() ||
    "Portfolio <onboarding@resend.dev>";
  const safeName = values.name.replace(/[\r\n]+/g, " ");

  try {
    const resend = getResend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: values.email,
      subject: `Portfolio message from ${safeName}`,
      text: `From: ${safeName} <${values.email}>\n\n${values.message}`,
    });

    if (error) {
      console.error("[contact] Resend error:", error);
      return {
        status: "error",
        message:
          "Your message couldn't be sent. Try again, or email me directly.",
        field: "form",
        values,
      };
    }
  } catch (err) {
    console.error("[contact] send failed:", err);
    return {
      status: "error",
      message:
        "Your message couldn't be sent. Try again, or email me directly.",
      field: "form",
      values,
    };
  }

  return { status: "success", message: "Message sent.", values: EMPTY };
}
