import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ssl = String(process.env.DB_SSL).toLowerCase() === 'true' ? { rejectUnauthorized: false } : undefined;

const common = {
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: 15000,
  charset: 'utf8mb4',
  dateStrings: true,        // dates come back as "YYYY-MM-DD HH:MM:SS" strings (the React app expects this)
  namedPlaceholders: true,  // allows :name style parameters
  ssl
};

export const pool = process.env.DATABASE_URL
  ? mysql.createPool({ uri: process.env.DATABASE_URL, ...common })
  : mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ...common
    });

// Keep every connection in UTC so created_at is consistent.
pool.pool.on('connection', (c) => c.query("SET time_zone = '+00:00'"));

/** Run a query and return the rows. */
export const query = async (sql, params) => (await pool.query(sql, params))[0];
/** Run a query and return the first row (or undefined). */
export const one = async (sql, params) => (await query(sql, params))[0];
/** Run INSERT/UPDATE/DELETE and return the result header (insertId, affectedRows). */
export const run = async (sql, params) => (await pool.query(sql, params))[0];

/** Create any missing tables from sql/schema.sql. Safe to run on every start. */
export async function initDb() {
  const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../sql/schema.sql');
  const sql = fs.readFileSync(file, 'utf8').replace(/^\s*--.*$/gm, '');
  for (const stmt of sql.split(';').map((s) => s.trim()).filter(Boolean)) await pool.query(stmt);

  // Existing databases: add comments.user_id (links a comment to the logged-in account).
  const col = await one("SHOW COLUMNS FROM comments LIKE 'user_id'");
  if (!col) await pool.query('ALTER TABLE comments ADD COLUMN user_id INT NULL, ADD INDEX idx_comments_user (user_id)');

  // Existing databases: add articles.custom_html (1 = body is your own full HTML, shown exactly as written).
  const ch = await one("SHOW COLUMNS FROM articles LIKE 'custom_html'");
  if (!ch) await pool.query('ALTER TABLE articles ADD COLUMN custom_html TINYINT(1) NOT NULL DEFAULT 0');
}

export const CATEGORIES = [
  'Business & Strategy', 'Finance & Economics', 'Management & Leadership', 'Marketing & Brands',
  'Technology & Business', 'Startups & Innovation', 'Industry & Corporate World', 'MBA & Learning'
];

export const FEEDBACK_CATS = ['Content', 'Design & usability', 'Suggestion', 'Bug or issue', 'Other'];
