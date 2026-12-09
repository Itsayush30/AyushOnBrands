# AyushOnBrands email features – deployment setup

## Features included
- Reader signup has an optional, **unchecked by default** marketing consent checkbox.
- Separate subscriber records preserve consent time, source and unsubscribe state.
- Article editor has a per-article "Send email notification to subscribers" option. Only published articles with this option enabled create a campaign.
- BullMQ + Redis processes campaigns with retry/backoff. Delivery rows prevent successful recipients from receiving duplicate messages when a campaign job retries.
- Every article email contains an unsubscribe link. Unsubscribing does not delete the reader account.
- Password reset uses a random 256-bit token, stores only its SHA-256 hash, expires after 15 minutes and is single-use.
- Admin has Subscribers and Campaigns tabs.

## 1. Environment variables
Copy `server/.env.example` to the environment configuration used by your Hostinger Node.js application. Do not commit the real `.env` file.

Set the existing `DB_*` values and a strong random `JWT_SECRET`. Configure Hostinger Email:

- `SMTP_HOST=smtp.hostinger.com`
- `SMTP_PORT=465`
- `SMTP_SECURE=true`
- `SMTP_USER=insights@ayushongbrands.com`
- `SMTP_PASS` = the mailbox password (keep it secret)
- `MAIL_FROM_NAME=AyushOnBrands`
- `SITE_URL=https://ayushonbrands.com`

Confirm the SMTP hostname and port shown in the Hostinger Email account for your mailbox/region before production use. Port 587 generally uses STARTTLS (`SMTP_SECURE=false`).

## 2. Redis / BullMQ
BullMQ requires a persistent Redis service. Create a Redis database with a provider that permits external TLS connections, then set `REDIS_URL` to the exact connection URL provided by that service (often `rediss://...`). Do not expose this URL in frontend variables or commit it to Git.

The worker runs inside the Node server process. For production, configure the Hostinger Node.js application to keep that process running. Redis must be reachable from the Hostinger server. If `REDIS_URL` is missing, the API still starts, but attempts to queue article announcements will return an error; configure Redis before enabling article notifications.

## 3. Install dependencies and deploy
From the project root:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm run build
```

Deploy the updated project and restart the Node.js application. The server runs the additive SQL schema/migrations on startup. Back up the database before deploying any schema changes.

## 4. Test checklist
1. Sign up with a test mailbox and leave the subscription checkbox unticked. Confirm no subscriber row is created.
2. Sign up again with a different test mailbox and tick the checkbox. Confirm a `subscribed` row appears in Admin → Subscribers.
3. Create a draft with the article email option enabled. Confirm no campaign is queued while it remains a draft.
4. Publish a test article with the option enabled. Confirm Admin → Campaigns shows the campaign and the test subscriber receives the email.
5. Click Unsubscribe and confirm the subscriber status changes to `unsubscribed`.
6. Request a password reset, use the link within 15 minutes, then confirm the same link cannot be reused.
7. Test a failed SMTP attempt and confirm BullMQ retries it. Inspect Admin → Campaigns and server logs.

## Important operational notes
- Send only to people who affirmatively opted in. The checkbox is intentionally not preselected.
- Use a valid domain sender and configure SPF, DKIM and DMARC for `ayushongbrands.com` in DNS using the records provided by Hostinger. These records improve authentication and deliverability.
- Start with small batches and monitor Hostinger sending limits. The current worker sends sequentially within each campaign to avoid bursts.
- The first campaign per article is intentionally unique. Editing an article later will not resend its announcement.
