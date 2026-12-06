# ayushonbrands.com – Full-Stack (React + Node + Hostinger MySQL)

**Stack:** React 18 + Vite + React Router · Node + Express · MySQL (`mysql2`) on Hostinger
**Extras:** JWT admin auth, bcrypt, Helmet, CORS, rate limiting, sanitize-html, comment moderation, contact inbox, view counts.

## 1. Add your database credentials
Open `server/.env` (dummy values are already there) and replace:
```
DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME   <- hPanel > Websites > Manage > Databases > Management
ADMIN_EMAIL / ADMIN_PASSWORD / JWT_SECRET             <- your admin login + a long random string
```
- Node running **on Hostinger** -> `DB_HOST=localhost`; leave Remote MySQL off.
- Node running **on your laptop / another host** -> use the remote host from hPanel and add your IP under **Databases > Remote MySQL**.
- Prefer one string? Set `DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/DBNAME` (URL-encode special characters).

## 2. Run
```bash
npm run install:all
npm run db:test            # checks the connection
npm run db:init            # creates missing tables (also runs automatically on server start)
npm run import -- ../legacy/old-site.html   # optional: import your 2 old articles
npm run dev                # web: http://localhost:5173   api: http://localhost:4000
```
Admin: http://localhost:5173/admin · Health: http://localhost:4000/api/health

## Tables
`articles`, `comments`, `messages`, `users`, `feedback`, `images` – defined in `server/sql/schema.sql` (you can also paste it into phpMyAdmin > SQL).

## Production
```bash
npm run build && NODE_ENV=production npm start   # Express serves client/dist
```
Set the same variables from `server/.env` in your host's environment-variables panel (do not upload `.env`).

## API
| Method | Route | Auth |
|---|---|---|
| GET | /api/articles?category=&q= | – |
| GET | /api/articles/:slug | – |
| GET | /api/images/:id | – (images uploaded from the admin panel, stored in MySQL) |
| GET | /api/categories | – |
| GET | /api/articles/:slug/comments | – |
| POST | /api/articles/:slug/comments | reader login required (published immediately) |
| POST | /api/users/signup, /api/users/login | – (returns a reader token) |
| GET | /api/users/me | reader |
| POST | /api/feedback | reader |
| POST | /api/contact | – |
| POST | /api/auth/login | – |
| GET/POST/PUT/DELETE | /api/admin/articles | admin |
| POST | /api/admin/upload | admin (raw image body, JPG/PNG/GIF/WebP, max 5 MB) |
| GET/PATCH/DELETE | /api/admin/comments | admin |
| GET | /api/admin/messages | admin |
| GET/DELETE | /api/admin/feedback | admin |

## Reader accounts (optional login)
Visitors can read everything without an account. **Log in / Sign up** buttons sit in the header; an account is only needed to comment.
- Sign up takes name, email and password (8+ chars). Passwords are stored as bcrypt hashes; the email is never shown publicly.
- Logged-in comments show the account name. Guests who try to comment get a "log in first" pop-up, and what they typed is kept.
- The new `users` table and `comments.user_id` column are created automatically on server start (existing data is kept).
- Comments go live immediately. You can still hide or delete any comment in /admin > comments.
- **Feedback:** logged-in readers can send a star rating, a type and a message from the floating Feedback button or the footer link. Read it in /admin > feedback (table `feedback`).

## Image upload (cover images)
In **/admin > New/Edit article** the cover image is now a file upload instead of a URL. The picture is saved in the `images` table and served from `/api/images/<id>`, so the blog reads it straight from your database. Big photos are shrunk in the browser first (max 1920 px wide). Old articles that still use an image URL keep working.

## Custom HTML article body
Tick **Custom HTML design** in the editor and paste your own HTML (a full `<!doctype html>` page, or just markup with its own `<style>`).
- The header, footer, title, author line, read time, views, share buttons and comments stay exactly as they are; only the article body is replaced by your design.
- Your HTML is shown inside an isolated frame, so your CSS can never change the site, and the site CSS never changes your design. The frame grows to fit your content.
- Dark mode: the frame's `<html>` gets class `dark` when the site is in dark mode, so you can write `html.dark .card{...}`.
- Supported: inline CSS, `<style>`, Google Fonts, images (`https://` links or images uploaded with *Upload image & get link*), CSS animations, `<details>`.
- Not supported: JavaScript (scripts are blocked for safety), and CSS/fonts loaded from CDNs other than Google Fonts.
- Untick the box to get the old behaviour (sanitized body styled by the site's CSS: `.def`, `.two > .box`, …). Existing articles stay in that mode.
- A new column `articles.body_type` is added automatically on server start.
