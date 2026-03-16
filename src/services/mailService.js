const nodemailer = require("nodemailer");
const config = require("../config/config");
const logger = require("../utils/logger");

// Simple backoff helper for retries.
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Prefer explicit SMTP when provided, otherwise fall back to service-based auth.
function createTransport() {
  const smtp = config.email.smtp;
  if (smtp.host) {
    return nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port || 587,
      secure: Boolean(smtp.secure),
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
    });
  }

  return nodemailer.createTransport({
    service: config.email.service || "gmail",
    auth: {
      user: config.email.user,
      pass: config.email.pass,
    },
  });
}

// Basic HTML-to-text fallback for email clients that prefer plain text.
function htmlToText(html) {
  return String(html)
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<\/?[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Retry wrapper for transient email failures.
async function withRetry(fn) {
  let attempt = 0;
  const maxAttempts = config.email.retries + 1;
  while (attempt < maxAttempts) {
    try {
      return await fn();
    } catch (err) {
      attempt += 1;
      if (attempt >= maxAttempts) throw err;
      const waitMs = config.email.retryDelayMs * Math.pow(2, attempt - 1);
      logger.warn("Email send failed, retrying", {
        attempt,
        waitMs,
        error: err.message,
      });
      await sleep(waitMs);
    }
  }
  return null;
}

async function sendMail(subject, html) {
  const transporter = createTransport();
  await transporter.verify();

  const mail = {
    from: config.email.from,
    to: config.email.recipients,
    subject,
    html,
    text: htmlToText(html),
  };

  await withRetry(() => transporter.sendMail(mail));
}

module.exports = sendMail;
