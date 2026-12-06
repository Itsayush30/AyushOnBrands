// Usage: npm run import -- ../legacy/old-site.html
// Reads the ARTICLES array from your old single-file frontend and inserts it into MySQL.
import 'dotenv/config';
import fs from 'fs';
import vm from 'vm';
import { initDb, run, pool } from '../src/db.js';
import { cleanBody } from '../src/sanitize.js';

const file = process.argv[2];
if (!file) { console.error('Provide the path to your old HTML file'); process.exit(1); }
const src = fs.readFileSync(file, 'utf8');
const start = src.indexOf('var ARTICLES=[');
const end = src.indexOf('/* ============ 3.');
if (start < 0 || end < 0) { console.error('Could not find ARTICLES in file'); process.exit(1); }
const arrText = src.slice(src.indexOf('[', start), src.lastIndexOf('];', end) + 1);
const articles = vm.runInNewContext('(' + arrText + ')');

await initDb();
for (const a of articles) {
  const d = new Date(a.date + ' 12:00 UTC');
  const iso = isNaN(d) ? new Date().toISOString() : d.toISOString();
  const r = await run(
    `INSERT IGNORE INTO articles(slug,title,category,excerpt,image,body,read_time,created_at)
     VALUES(?,?,?,?,?,?,?,?)`,
    [a.slug, a.title, a.category, a.excerpt, a.image, cleanBody(a.body), a.read, iso.slice(0, 19).replace('T', ' ')]
  );
  console.log(r.affectedRows ? 'Imported' : 'Skipped (exists)', '-', a.title);
}
await pool.end();
