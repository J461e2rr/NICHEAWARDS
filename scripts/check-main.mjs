import { mainBallotEndpoint } from '../pages-build/main-ballot-config.js';

const origin = new URL(process.env.PAGES_URL).origin;
const options = await fetch(mainBallotEndpoint, {
  method: 'OPTIONS',
  headers: { Origin: origin, 'Access-Control-Request-Method': 'PUT' },
  signal: AbortSignal.timeout(10000),
});
if (options.status !== 204 || options.headers.get('Access-Control-Allow-Origin') !== origin) {
  throw new Error('Main ballot preflight failed');
}
const response = await fetch(mainBallotEndpoint, { headers: { Origin: origin }, signal: AbortSignal.timeout(10000) });
if (response.status !== 401 || (await response.json()).error !== 'telegram_login') {
  throw new Error('Main ballot must require Telegram authentication');
}
