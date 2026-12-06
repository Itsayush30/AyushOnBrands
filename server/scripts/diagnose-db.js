import dotenv from 'dotenv';
import net from 'net';
import mysql from 'mysql2/promise';
import { fileURLToPath } from 'url';
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
const { DB_HOST: host, DB_PORT, DB_USER: user, DB_PASSWORD: password, DB_NAME: database } = process.env;
const port = Number(DB_PORT) || 3306;
console.log(`Target: ${user}@${host}:${port}/${database}`);
if (!host || ['localhost', '127.0.0.1'].includes(host)) console.log('PROBLEM: DB_HOST is localhost. Use the remote host from hPanel > Remote MySQL.');
await new Promise((ok) => {
    const s = net.connect({ host, port, timeout: 8000 });
    s.once('data', () => { console.log('1) TCP: server answered'); s.destroy(); ok(); });
    s.once('error', (e) => { console.log('1) TCP: FAILED', e.code, '-> IP not whitelisted or wrong host'); ok(); });
    s.once('timeout', () => { console.log('1) TCP: TIMEOUT'); s.destroy(); ok(); });
});
for (const [n, o] of Object.entries({ 'A no-SSL+keyRetrieval': { allowPublicKeyRetrieval: true }, 'B SSL': { ssl: { rejectUnauthorized: false } }, 'C default': {} })) {
    try { const c = await mysql.createConnection({ host, port, user, password, database, connectTimeout: 10000, ...o }); await c.query('SELECT 1'); await c.end(); console.log('2)', n, 'WORKS'); }
    catch (e) { console.log('2)', n, 'failed:', e.code || e.message); }
}
