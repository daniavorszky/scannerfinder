// POST /api/lead — ROI calculator lead form. Emails the answers to ADMIN_EMAIL through Maileroo (EU-friendly; FormSubmit dropped for GDPR).
import { json, readJson, str, isEmail, esc } from '../_lib/util.js';
import { verificat } from '../_lib/turnstile.js';
import { sendMail, mailHtml } from '../_lib/mail.js';

const FIELDS = ['email', 'country', 'budget', 'timeline', 'background', 'distributors_may_contact', 'device', 'device_price', 'session_price', 'sessions_per_week', 'payback', 'net_per_month', 'page'];

export async function onRequestPost({ request, env }) {
  const b = await readJson(request);
  if (!b) return json({ ok: false, error: 'bad_request' }, 400);
  if (b._honey) return json({ ok: true }); // honeypot: pretend success
  const d = Object.fromEntries(FIELDS.map((k) => [k, str(b[k], k === 'page' ? 300 : 120)]));
  d.email = d.email.toLowerCase();
  if (!isEmail(d.email) || !d.country || !d.timeline) return json({ ok: false, error: 'missing_fields' }, 400);
  if (!(await verificat(request, env, b['cf-turnstile-response']))) return json({ ok: false, error: 'bot' }, 403);

  const rows = FIELDS.filter((k) => d[k]).map((k) => `${k}: ${d[k]}`);
  const sent = await sendMail(env, {
    to: env.ADMIN_EMAIL,
    replyTo: d.email,
    subject: `ScannerFinder ROI lead: ${d.device || 'device'} (${d.country}, ${d.timeline})`,
    text: rows.join('\n'),
    html: mailHtml(FIELDS.filter((k) => d[k]).map((k) => `<b>${k}</b>: ${esc(d[k])}`)),
  });
  // 424, not 5xx: Cloudflare replaces 5xx bodies from Functions with its own page, and the form needs the JSON.
  if (!sent.ok) return json({ ok: false, error: 'mail_failed' }, 424);
  return json({ ok: true });
}
