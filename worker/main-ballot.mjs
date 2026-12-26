import previous from './ballot.mjs';
import { telegramEnabled, telegramVoter } from './telegram.mjs';

const route = '/api/main-ballot';

async function mainBallot(request, env) {
  const origin = request.headers.get('Origin');
  const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });
  const reply = (body, status = 200) => Response.json(body, { headers, status });
  const allowed = String(env.PAGES_ORIGIN || '').split(',').map(value => value.trim());
  if (origin && origin !== new URL(request.url).origin && !allowed.includes(origin)) {
    return reply({ error: 'origin' }, 403);
  }
  if (origin) headers.set('Access-Control-Allow-Origin', origin);
  if (request.method === 'OPTIONS') {
    headers.set('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    return new Response(null, { status: 204, headers });
  }
  if (request.method === 'PUT') return reply({ error: 'voting_closed' }, 410);
  if (request.method !== 'GET') return reply({ error: 'method' }, 405);
  if (!telegramEnabled(env)) return reply({ error: 'unavailable' }, 503);
  const token = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
  const identity = await telegramVoter(token || '', env);
  if (!identity) return reply({ error: 'telegram_login' }, 401);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(identity));
  const voter = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');

  try {
    const { results } = await env.DB.prepare(
      'SELECT nomination, nominee FROM main_votes WHERE voter_hash = ?',
    ).bind(voter).all();
    return reply({ choices: Object.fromEntries(results.map(row => [row.nomination, row.nominee])) });
  } catch (error) {
    console.error('Main ballot request failed:', error.message);
    return reply({ error: 'storage' }, 503);
  }
}

export default {
  fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/api/ballot' && request.method === 'PUT') return Response.json({ error: 'voting_closed' }, { status: 410 });
    return path === route ? mainBallot(request, env) : previous.fetch(request, env);
  },
};
