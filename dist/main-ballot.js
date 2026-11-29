import { mainBallotEndpoint as endpoint } from './main-ballot-config.js';

const previewKey = 'niche-awards-main-local-v1';
const sessionKey = 'niche-awards-telegram-v1';
const storage = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};

export function createBallot(onChange) {
  let choices = {};
  let ready = !endpoint;
  let busy = false;
  let token = '';
  const note = document.querySelector('.preview-note');
  const login = document.querySelector('#main-telegram-login');
  const retry = document.querySelector('#main-ballot-retry');

  function update(message, canRetry = false) {
    note.textContent = message;
    login.hidden = !endpoint || Boolean(token);
    retry.hidden = !canRetry;
    onChange();
  }

  async function request(options = {}) {
    const response = await fetch(endpoint, {
      ...options,
      headers: { Authorization: 'Bearer ' + token, ...options.headers },
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401) {
      token = '';
      storage.set(sessionKey, '');
      ready = false;
      choices = {};
      throw new Error('telegram_login');
    }
    if (!response.ok) throw new Error('ballot_request');
    return response.json();
  }

  async function load() {
    busy = true;
    update('Загружаем твои голоса…');
    try {
      choices = (await request()).choices;
      ready = true;
      update('Один голос в каждой номинации. Выбор можно изменить или отменить.');
    } catch {
      ready = false;
      update(token ? 'Не удалось загрузить голоса.' : 'Войди через Telegram, чтобы проголосовать.', Boolean(token));
    } finally {
      busy = false;
      onChange();
    }
  }

  return {
    choice: nomination => choices[nomination],
    available: () => ready && !busy,
    async start() {
      if (!endpoint) {
        try {
          const saved = JSON.parse(storage.get(previewKey));
          if (saved && typeof saved === 'object' && !Array.isArray(saved)) choices = saved;
        } catch {}
        return;
      }
      const hash = new URLSearchParams(location.hash.slice(1));
      token = hash.get('tg_session') || storage.get(sessionKey) || '';
      if (hash.has('tg_session') || hash.has('tg_error')) {
        history.replaceState(null, '', location.pathname + location.search + '#voting');
        document.querySelector('#voting').scrollIntoView();
        if (hash.has('tg_session')) storage.set(sessionKey, token);
      }
      login.href = new URL('/api/telegram/start', endpoint).href;
      retry.addEventListener('click', load);
      if (token) await load();
      else update(hash.has('tg_error') ? 'Вход через Telegram не удался. Попробуй ещё раз.' : 'Войди через Telegram, чтобы проголосовать.');
    },
    async save(nomination, nominee) {
      if (!ready || busy) return false;
      if (endpoint) {
        busy = true;
        update('Сохраняем голос…');
        try {
          const saved = await request({
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nomination, nominee }),
          });
          if (saved.nomination !== nomination || saved.nominee !== nominee) throw new Error('unexpected_vote');
        } catch {
          if (token) await load();
          busy = false;
          update(token ? 'Сохранение не подтверждено. Проверь текущий выбор.' : 'Войди через Telegram, чтобы проголосовать.', Boolean(token));
          return false;
        }
        busy = false;
      }
      if (nominee === null) delete choices[nomination];
      else choices[nomination] = nominee;
      if (endpoint) update(nominee === null ? 'Голос отменён.' : 'Голос сохранён.');
      else {
        storage.set(previewKey, JSON.stringify(choices));
        onChange();
      }
      return true;
    },
  };
}
