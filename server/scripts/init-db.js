// npm run db:init  -> creates missing tables
import 'dotenv/config';
import { initDb, query, pool } from '../src/db.js';

await initDb();
console.log('Tables ready:', (await query('SHOW TABLES')).map((r) => Object.values(r)[0]).join(', '));
await pool.end();
