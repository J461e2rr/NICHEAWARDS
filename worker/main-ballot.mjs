import previous from './ballot.mjs';
import { telegramEnabled, telegramVoter } from './telegram.mjs';
import { categories } from '../dist/nominees.js';

const roster = new Map(categories.map(round => [round.id, new Set(round.candidates.map(candidate => candidate.id))]));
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
  if (!['GET', 'PUT'].includes(request.method)) return reply({ error: 'method' }, 405);
  if (!telegramEnabled(env)) return reply({ error: 'unavailable' }, 503);
  const token = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
  const identity = await telegramVoter(token || '', env);
  if (!identity) return reply({ error: 'telegram_login' }, 401);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(identity));
  const voter = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');

  try {
    if (request.method === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT nomination, nominee FROM main_votes WHERE voter_hash = ?',
      ).bind(voter).all();
      return reply({ choices: Object.fromEntries(results.map(row => [row.nomination, row.nominee])) });
    }
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply({ error: 'content-type' }, 415);
    const reader = request.body?.getReader();
    if (!reader) return reply({ error: 'json' }, 400);
    const body = new Uint8Array(512);
    let length = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (length + value.length > body.length) {
        await reader.cancel();
        return reply({ error: 'size' }, 413);
      }
      body.set(value, length);
      length += value.length;
    }
    let payload;
    try { payload = JSON.parse(new TextDecoder().decode(body.subarray(0, length))); }
    catch { return reply({ error: 'json' }, 400); }
    const { nomination, nominee } = payload ?? {};
    const members = roster.get(nomination);
    if (!members?.size || (nominee !== null && !members.has(nominee))) {
      return reply({ error: 'ballot' }, 400);
    }
    if (nominee === null) {
      await env.DB.prepare('DELETE FROM main_votes WHERE voter_hash = ? AND nomination = ?')
        .bind(voter, nomination).run();
    } else {
      await env.DB.prepare(`
        INSERT INTO main_votes (voter_hash, nomination, nominee) VALUES (?, ?, ?)
        ON CONFLICT (voter_hash, nomination) DO UPDATE SET nominee = excluded.nominee
      `).bind(voter, nomination, nominee).run();
    }
    return reply({ nomination, nominee });
  } catch (error) {
    console.error('Main ballot request failed:', error.message);
    return reply({ error: 'storage' }, 503);
  }
}

export default {
  fetch(request, env) {
    return new URL(request.url).pathname === route ? mainBallot(request, env) : previous.fetch(request, env);
  },
};
