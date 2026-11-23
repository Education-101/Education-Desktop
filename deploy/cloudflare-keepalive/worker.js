/**
 * Keeps the free Render server awake: Render puts a free web service to sleep
 * after 15 minutes without requests, and waking it takes about a minute.
 * This Worker visits /health every 10 minutes (a Cron Trigger), so teachers
 * and parents never wait. Free on Cloudflare's Workers plan.
 *
 * Set up (Cloudflare dashboard):
 *   Workers & Pages → Create → Worker → paste this file → Deploy
 *   Settings → Variables: SERVER_URL = https://<your-service>.onrender.com
 *   Settings → Triggers → Cron Triggers → add  "* /10 * * * *"  (without the space)
 *
 * Opening the Worker's own address shows the last check, to see that it works.
 */
export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(ping(env));
  },
  async fetch(_request, env) {
    const result = await ping(env);
    return new Response(JSON.stringify(result, null, 2), { headers: { 'content-type': 'application/json' } });
  },
};

async function ping(env) {
  const url = `${(env.SERVER_URL || '').replace(/\/$/, '')}/health`;
  if (!env.SERVER_URL) return { ok: false, error: 'Set the SERVER_URL variable' };
  const started = Date.now();
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'edumanage-keepalive' } });
    return { ok: res.ok, status: res.status, ms: Date.now() - started, url };
  } catch (e) {
    return { ok: false, error: String(e), url };
  }
}
