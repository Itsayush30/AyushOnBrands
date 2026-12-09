import nodemailer from 'nodemailer';

const configured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
let transporter;
function getTransport() {
  if (!configured()) throw new Error('Email is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS.');
  if (!transporter) transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.hostinger.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE ?? 'true') === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  return transporter;
}
const from = () => `"${process.env.MAIL_FROM_NAME || 'AyushOnBrands'}" <${process.env.SMTP_USER}>`;
const site = () => (process.env.SITE_URL || 'https://ayushonbrands.com').replace(/\/$/, '');
export async function sendMail({ to, subject, html, text, headers }) {
  return getTransport().sendMail({ from: from(), to, subject, html, text, headers });
}
export async function sendPasswordReset(email, token) {
  const url = `${site()}/reset-password?token=${encodeURIComponent(token)}`;
  return sendMail({ to: email, subject: 'Reset your AyushOnBrands password',
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;line-height:1.6"><h2>Reset your password</h2><p>We received a request to reset your AyushOnBrands password.</p><p><a href="${url}" style="background:#171717;color:#fff;padding:12px 18px;text-decoration:none;border-radius:6px">Reset password</a></p><p>This link expires in 15 minutes and can only be used once. If you did not request this, you can ignore this email.</p><p>— AyushOnBrands</p></div>`, text: `Reset your password: ${url}\nThis link expires in 15 minutes.` });
}
export async function sendArticleEmail(subscriber, article, unsubscribeToken) {
  const articleUrl = `${site()}/post/${encodeURIComponent(article.slug)}`;
  const unsubscribeUrl = `${site()}/api/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  const excerpt = article.excerpt || 'A new article is now available on AyushOnBrands.';
  return sendMail({ to: subscriber.email, subject: `New on AyushOnBrands: ${article.title}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222;line-height:1.65"><p style="letter-spacing:2px;font-size:12px">AYUSHONBRANDS INSIGHTS</p><h1 style="font-size:27px">${escapeHtml(article.title)}</h1><p>${escapeHtml(excerpt)}</p><p><a href="${articleUrl}" style="display:inline-block;background:#171717;color:#fff;padding:12px 18px;text-decoration:none;border-radius:5px">Read the article</a></p><hr style="border:0;border-top:1px solid #ddd"><p style="font-size:12px;color:#666">You received this because you subscribed to AyushOnBrands Insights. <a href="${unsubscribeUrl}">Unsubscribe</a>.</p></div>`,
    text: `${article.title}\n\n${excerpt}\n\nRead: ${articleUrl}\n\nUnsubscribe: ${unsubscribeUrl}`,
    headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } });
}
export async function sendUnsubscribeConfirmation(email) {
  return sendMail({ to: email, subject: 'You have unsubscribed from AyushOnBrands Insights',
    text: 'You have been unsubscribed from AyushOnBrands Insights. You will no longer receive new article emails. You can subscribe again from our website.' });
}
function escapeHtml(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
