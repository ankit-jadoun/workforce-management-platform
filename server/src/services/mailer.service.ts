import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

const transporter = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    })
  : null;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

type LinkEmail = { to: string; name: string; subject: string; intro: string; path: string; token: string };

export async function sendActionLink(message: LinkEmail): Promise<void> {
  const url = new URL(message.path, env.CLIENT_ORIGIN);
  url.searchParams.set('token', message.token);

  if (!transporter) {
    if (env.NODE_ENV === 'production') {
      throw new AppError(503, 'EMAIL_UNAVAILABLE', 'Email delivery is not configured.');
    }
    console.info(`[development email for ${message.to}] ${url.toString()}`);
    return;
  }

  const name = escapeHtml(message.name);
  const safeUrl = escapeHtml(url.toString());
  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: message.to,
    subject: message.subject,
    text: `${message.intro}\n\n${url.toString()}\n\nThis link expires soon and can only be used once.`,
    html: `<p>Hello ${name},</p><p>${message.intro}</p><p><a href="${safeUrl}">Continue securely</a></p><p>This link expires soon and can only be used once.</p>`,
  });
}

export async function sendNotificationEmail(message: { to: string; subject: string; body: string; link: string }) {
  if (!transporter) return 'unavailable' as const;
  const path = message.link.startsWith('/') && !message.link.startsWith('//') ? message.link : '/dashboard';
  const url = new URL(path, env.CLIENT_ORIGIN);
  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: message.to,
    subject: message.subject,
    text: `${message.body}\n\n${url.toString()}`,
    html: `<p>${escapeHtml(message.body).replace(/\n/g, '<br />')}</p><p><a href="${escapeHtml(url.toString())}">Open workforce workspace</a></p>`,
  });
  return 'sent' as const;
}
