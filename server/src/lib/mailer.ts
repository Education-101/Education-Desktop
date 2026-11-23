import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import nodemailer from 'nodemailer';
import type { Lang } from './i18n';

/**
 * Sends email. With an email service set in the environment it really sends:
 *
 *   GMAIL_SCRIPT_URL=…  GMAIL_SCRIPT_SECRET=…
 *     your own Gmail through a small Google Apps Script (deploy/gmail-relay):
 *     plain HTTPS, so it works on hosts that block mail ports (Render's free plan)
 *   or SMTP_HOST=smtp.gmail.com  SMTP_PORT=587  SMTP_USER=…  SMTP_PASS=…
 *   MAIL_FROM="Lycée Lkbir <school@example.com>"   (SMTP_SECURE=true for port 465)
 *
 * Without one, each email is saved as an .html file in the outbox folder
 * (MAIL_OUTBOX, default server/.outbox) to open in a browser — handy for the
 * demo. Tests keep them in memory only.
 */

export type Mail = { to: string; subject: string; text: string; html: string };
export type Delivery =
  | { sent: true; to: string; via: 'smtp' | 'api' | 'outbox'; file?: string }
  | { sent: false; to: string; error: string };

/** Every email of this run, newest last (for tests and the demo). */
export const sentMail: Mail[] = [];

const smtp = () => {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? '' } : undefined,
  });
};

/** The sender's name in MAIL_FROM ("Name <a@b.c>"), shown in the inbox. */
const senderName = () => process.env.MAIL_FROM?.match(/^\s*"?([^"<]*?)"?\s*</)?.[1]?.trim() || undefined;

/**
 * Sends through the Gmail account that deployed the Apps Script relay: the
 * script checks the shared secret and calls GmailApp.sendEmail.
 */
const sendWithGmailScript = async (mail: Mail, url: string, secret: string): Promise<Delivery> => {
  try {
    // Apps Script answers a POST with a redirect to the result; fetch follows it
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html, name: senderName() }),
      redirect: 'follow',
    });
    const body = await res.text();
    let answer: { ok?: boolean; error?: string } = {};
    try {
      answer = JSON.parse(body);
    } catch {
      return { sent: false, to: mail.to, error: `Gmail script: unexpected answer (${res.status})` };
    }
    if (!answer.ok) return { sent: false, to: mail.to, error: `Gmail script: ${answer.error ?? res.status}` };
    return { sent: true, to: mail.to, via: 'api' };
  } catch (e) {
    return { sent: false, to: mail.to, error: e instanceof Error ? e.message : String(e) };
  }
};

const testing = () => process.env.NODE_ENV === 'test' || !!process.env.VITEST;
const outboxDir = () => process.env.MAIL_OUTBOX ?? join(import.meta.dirname, '..', '..', '.outbox');

export const sendMail = async (mail: Mail): Promise<Delivery> => {
  sentMail.push(mail);
  const { GMAIL_SCRIPT_URL, GMAIL_SCRIPT_SECRET } = process.env;
  if (!testing() && GMAIL_SCRIPT_URL && GMAIL_SCRIPT_SECRET) return sendWithGmailScript(mail, GMAIL_SCRIPT_URL, GMAIL_SCRIPT_SECRET);
  const transport = testing() ? null : smtp();
  if (transport) {
    try {
      await transport.sendMail({
        from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
        to: mail.to,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      });
      return { sent: true, to: mail.to, via: 'smtp' };
    } catch (e) {
      return { sent: false, to: mail.to, error: e instanceof Error ? e.message : String(e) };
    }
  }
  if (testing()) return { sent: true, to: mail.to, via: 'outbox' };
  try {
    const dir = outboxDir();
    mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const file = join(dir, `${stamp}_${mail.to.replace(/[^a-z0-9@._-]/gi, '_')}.html`);
    writeFileSync(file, `<!-- To: ${mail.to} | Subject: ${mail.subject} -->\n${mail.html}`, 'utf8');
    return { sent: true, to: mail.to, via: 'outbox', file };
  } catch (e) {
    return { sent: false, to: mail.to, error: e instanceof Error ? e.message : String(e) };
  }
};

// ── the account email ────────────────────────────────────────────────────────

export type AccountApp = 'teacher' | 'student' | 'parent';

const TEXT: Record<Lang, {
  subject: (school: string) => string;
  hello: (name: string) => string;
  intro: (school: string, app: string) => string;
  app: Record<AccountApp, string>;
  login: string;
  password: string;
  steps: string[];
  keep: string;
}> = {
  en: {
    subject: (s) => `Your ${s} app account`,
    hello: (n) => `Hello ${n},`,
    intro: (s, a) => `${s} has created your account for the ${a}.`,
    app: { teacher: 'EduManage Teacher app', student: 'EduManage app, student space', parent: 'EduManage app, parent space' },
    login: 'Sign-in name',
    password: 'Password (for the first sign-in)',
    steps: ['Open the app and sign in with these details.', 'The app then asks you to choose your own password.'],
    keep: 'Keep this email private. If you did not expect it, tell the school.',
  },
  fr: {
    subject: (s) => `Votre compte de l'application de ${s}`,
    hello: (n) => `Bonjour ${n},`,
    intro: (s, a) => `${s} a créé votre compte pour l'${a}.`,
    app: { teacher: 'application EduManage Enseignant', student: 'application EduManage, espace élève', parent: 'application EduManage, espace parents' },
    login: 'Identifiant',
    password: 'Mot de passe (pour la première connexion)',
    steps: ["Ouvrez l'application et connectez-vous avec ces informations.", "L'application vous demandera ensuite de choisir votre propre mot de passe."],
    keep: "Gardez cet e-mail pour vous. Si vous ne l'attendiez pas, prévenez l'établissement.",
  },
  ar: {
    subject: (s) => `حسابك في تطبيق ${s}`,
    hello: (n) => `مرحبًا ${n}،`,
    intro: (s, a) => `أنشأت ${s} حسابك في ${a}.`,
    app: { teacher: 'تطبيق EduManage للأساتذة', student: 'تطبيق EduManage، فضاء التلميذ', parent: 'تطبيق EduManage، فضاء الأولياء' },
    login: 'اسم الدخول',
    password: 'كلمة المرور (لأول دخول)',
    steps: ['افتح التطبيق وسجّل الدخول بهذه المعطيات.', 'سيطلب منك التطبيق بعد ذلك اختيار كلمة مرورك الخاصة.'],
    keep: 'احتفظ بهذه الرسالة لنفسك. إن لم تكن تنتظرها فأبلغ المؤسسة.',
  },
};

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** The email with a new account's sign-in name and one-time password, in the admin's language. */
export const accountMail = (
  lang: Lang,
  a: { to: string; name: string; school: string; app: AccountApp; login: string; password: string },
): Mail => {
  const x = TEXT[lang];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const text = [
    x.hello(a.name),
    '',
    x.intro(a.school, x.app[a.app]),
    '',
    `${x.login}: ${a.login}`,
    `${x.password}: ${a.password}`,
    '',
    ...x.steps,
    '',
    x.keep,
  ].join('\n');
  const html = `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><title>${escape(x.subject(a.school))}</title></head>
<body style="font-family:Arial,sans-serif;background:#f3f5f9;padding:24px;color:#111827">
<div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:24px;border:1px solid #e5e7eb">
<p style="font-size:18px;font-weight:bold;margin:0 0 4px">${escape(a.school)}</p>
<p>${escape(x.hello(a.name))}</p>
<p>${escape(x.intro(a.school, x.app[a.app]))}</p>
<table style="border-collapse:collapse;margin:16px 0;width:100%">
<tr><td style="padding:8px;color:#6b7280">${escape(x.login)}</td><td style="padding:8px;font-weight:bold" dir="ltr">${escape(a.login)}</td></tr>
<tr><td style="padding:8px;color:#6b7280">${escape(x.password)}</td><td style="padding:8px;font-weight:bold;font-family:monospace;font-size:16px" dir="ltr">${escape(a.password)}</td></tr>
</table>
<ol>${x.steps.map((s) => `<li>${escape(s)}</li>`).join('')}</ol>
<p style="color:#6b7280;font-size:13px">${escape(x.keep)}</p>
</div></body></html>`;
  return { to: a.to, subject: x.subject(a.school), text, html };
};
