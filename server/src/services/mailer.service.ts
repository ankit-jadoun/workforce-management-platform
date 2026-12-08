import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

async function sendEmail(message: EmailMessage): Promise<void> {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    throw new AppError(
      503,
      "EMAIL_UNAVAILABLE",
      "Email delivery is not configured.",
    );
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
    });

    if (!response.ok) {
      console.error("Resend email delivery failed:", response.status);

      throw new AppError(
        502,
        "EMAIL_DELIVERY_FAILED",
        "Email delivery failed. Please try again later.",
      );
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    console.error("Resend API request failed.");

    throw new AppError(
      502,
      "EMAIL_DELIVERY_FAILED",
      "Email service is temporarily unavailable.",
    );
  }
}

type LinkEmail = {
  to: string;
  name: string;
  subject: string;
  intro: string;
  path: string;
  token: string;
};

export async function sendActionLink(message: LinkEmail): Promise<void> {
  const url = new URL(message.path, env.CLIENT_ORIGIN);
  url.searchParams.set("token", message.token);

  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV === "production") {
      throw new AppError(
        503,
        "EMAIL_UNAVAILABLE",
        "Email delivery is not configured.",
      );
    }

    console.info(`[development email for ${message.to}] ${url.toString()}`);
    return;
  }

  const name = escapeHtml(message.name);
  const safeUrl = escapeHtml(url.toString());

  await sendEmail({
    to: message.to,
    subject: message.subject,
    text: `${message.intro}\n\n${url.toString()}\n\nThis link expires soon and can only be used once.`,
    html: `<p>Hello ${name},</p><p>${message.intro}</p><p><a href="${safeUrl}">Continue securely</a></p><p>This link expires soon and can only be used once.</p>`,
  });
}

export async function sendNotificationEmail(message: {
  to: string;
  subject: string;
  body: string;
  link: string;
}) {
  if (!env.RESEND_API_KEY) {
    return "unavailable" as const;
  }

  const path =
    message.link.startsWith("/") && !message.link.startsWith("//")
      ? message.link
      : "/dashboard";

  const url = new URL(path, env.CLIENT_ORIGIN);

  await sendEmail({
    to: message.to,
    subject: message.subject,
    text: `${message.body}\n\n${url.toString()}`,
    html: `<p>${escapeHtml(message.body).replace(/\n/g, "<br />")}</p><p><a href="${escapeHtml(url.toString())}">Open workforce workspace</a></p>`,
  });

  return "sent" as const;
}
export async function sendPasswordChangeCode(message: { to: string; name: string; code: string }): Promise<void> {
  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV === 'production') {
      throw new AppError(503, 'EMAIL_UNAVAILABLE', 'Email delivery is not configured.');
    }
    console.info('[development password change code for ' + message.to + '] ' + message.code);
    return;
  }

  const name = escapeHtml(message.name);
  await sendEmail({
    to: message.to,
    subject: 'Verify your Workforce password change',
    text: 'Hello ' + message.name + ', your password change verification code is ' + message.code + '. It expires in 10 minutes.',
    html: '<p>Hello ' + name + ',</p><p>Your password change verification code is:</p><p style="font-size:24px;font-weight:700;letter-spacing:6px">' +
      message.code + '</p><p>This code expires in 10 minutes. If you did not request this, you can ignore this email.</p>',
  });
}