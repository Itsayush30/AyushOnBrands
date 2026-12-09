import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { query, one, run } from './db.js';
import { sendArticleEmail } from './email.js';

let queue;
let connection;
export function emailQueueEnabled() { return Boolean(process.env.REDIS_URL); }
export async function enqueueArticleCampaign(articleId) {
  if (!emailQueueEnabled()) throw new Error('REDIS_URL is required to queue article email campaigns.');
  if (!queue) throw new Error('Email queue is not ready.');
  return queue.add('article-announcement', { articleId }, {
    jobId: `article-${articleId}-${Date.now()}`,
    attempts: 5,
    backoff: { type: 'exponential', delay: 30000 },
    removeOnComplete: 500,
    removeOnFail: 1000
  });
}
export async function startEmailQueue() {
  if (!emailQueueEnabled()) { console.warn('Email queue disabled: configure REDIS_URL to enable BullMQ.'); return; }
  connection = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: true });
  connection.on('error', err => console.error('Redis queue connection error:', err.message));
  queue = new Queue('aob-email', { connection });
  const workerConnection = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: true });
  workerConnection.on('error', err => console.error('Redis worker connection error:', err.message));
  const worker = new Worker('aob-email', async job => {
    const article = await one('SELECT id,slug,title,excerpt,email_notify FROM articles WHERE id=? AND published=1', [job.data.articleId]);
    if (!article) return { skipped: 'Article is not published' };
    if (!article.email_notify) { await run("UPDATE email_campaigns SET status='cancelled' WHERE article_id=? AND status='queued'", [article.id]); return { skipped: 'Email notification was disabled before processing' }; }
    const subscribers = await query("SELECT id,email,unsubscribe_token FROM subscribers WHERE status='subscribed'");
    let sent = 0;
    for (const sub of subscribers) {
      if (!sub.unsubscribe_token) continue;
      await run('INSERT INTO email_deliveries(article_id,subscriber_id,status) VALUES(?,?,\'queued\') ON DUPLICATE KEY UPDATE status=IF(status=\'sent\',status,\'queued\')', [article.id, sub.id]);
      const delivery = await one('SELECT id,status FROM email_deliveries WHERE article_id=? AND subscriber_id=?', [article.id, sub.id]);
      if (delivery?.status === 'sent') continue;
      try {
        await sendArticleEmail(sub, article, sub.unsubscribe_token);
        await run("UPDATE email_deliveries SET status='sent',sent_at=NOW(),error=NULL WHERE id=?", [delivery.id]);
        sent++;
      } catch (e) {
        await run("UPDATE email_deliveries SET status='failed',error=? WHERE id=?", [String(e.message).slice(0,500), delivery.id]);
        throw e; // BullMQ retry; sent recipients are skipped on retry
      }
    }
    await run("UPDATE email_campaigns SET status='sent',sent_count=?,completed_at=NOW() WHERE article_id=?", [sent, article.id]);
    return { sent };
  }, { connection: workerConnection, concurrency: 2 });
  worker.on('failed', async (job, err) => {
    console.error('Email campaign job failed:', job?.id, err.message);
    if (job?.data?.articleId && job.attemptsMade >= Number(job.opts.attempts || 1)) await run("UPDATE email_campaigns SET status='failed',last_error=? WHERE article_id=?", [String(err.message).slice(0,500), job.data.articleId]).catch(console.error);
  });
  console.log('BullMQ email worker started');
}
