import { categories } from './nominees.js?v=3';
import { createBallot } from './main-ballot.js';

const template = document.querySelector('#round-card-template');
const list = document.querySelector('#category-list');
const cards = document.querySelector('#round-cards');
const dialog = document.querySelector('#material-dialog');
const materialItems = document.querySelector('#material-items');
const updateControls = [];
const ballot = createBallot(() => updateControls.forEach(update => update()));
ballot.start();

const create = (tag, text = '') => {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
};
function button(label, action) {
  const control = create('button', label);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}
function image(url, label = '') {
  const element = new Image();
  element.src = url;
  element.alt = label;
  element.loading = 'lazy';
  return element;
}

function timestamp(seconds) {
  const time = Math.floor(Number.isFinite(seconds) ? seconds : 0);
  return Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0');
}
function audioPlayer(item, signal) {
  const player = create('audio');
  player.preload = 'metadata';
  const track = create('section');
  track.className = 'custom-player';
  const seek = create('input');
  seek.type = 'range';
  seek.min = 0;
  seek.max = 0;
  seek.step = .1;
  seek.value = 0;
  seek.disabled = true;
  seek.setAttribute('aria-label', 'Позиция трека «' + item.label + '»');
  const time = create('span', '0:00');
  time.className = 'track-time';
  const error = create('p');
  error.className = 'track-error';
  error.hidden = true;
  error.setAttribute('role', 'status');
  const toggle = button('Слушать', async () => {
    if (!player.paused) {
      player.pause();
      return;
    }
    for (const other of materialItems.querySelectorAll('audio')) if (other !== player) other.pause();
    try { await player.play(); }
    catch { error.hidden = false; error.textContent = 'Не удалось воспроизвести трек.'; }
  });
  toggle.className = 'round-vote';
  toggle.disabled = true;
  fetch(item.url, { signal })
    .then(response => {
      if (!response.ok) throw new Error('Audio request failed');
      return response.blob();
    })
    .then(blob => {
      if (signal.aborted) return;
      const source = URL.createObjectURL(blob);
      signal.addEventListener('abort', () => URL.revokeObjectURL(source), { once: true });
      player.src = source;
      toggle.disabled = false;
    })
    .catch(() => {
      if (signal.aborted) return;
      error.hidden = false;
      error.textContent = 'Не удалось загрузить трек.';
    });
  const showTime = () => {
    seek.value = player.currentTime;
    time.textContent = timestamp(player.currentTime) + ' / ' + timestamp(player.duration);
  };
  player.addEventListener('loadedmetadata', () => {
    seek.max = Number.isFinite(player.duration) ? player.duration : 0;
    seek.disabled = !Number.isFinite(player.duration);
    showTime();
  });
  player.addEventListener('timeupdate', showTime);
  player.addEventListener('play', () => { toggle.textContent = 'Пауза'; });
  player.addEventListener('pause', () => { toggle.textContent = 'Слушать'; });
  seek.addEventListener('input', () => { player.currentTime = Number(seek.value); });
  const controls = create('div');
  controls.className = 'track-controls';
  controls.append(toggle, seek, time);
  track.append(create('h3', item.label), player, controls, error);
  return track;
}

function photoGallery(photos) {
  const gallery = create('figure');
  gallery.className = 'photo-gallery';
  let index = 0;
  const photo = image(photos[0].url, photos[0].label);
  const info = create('figcaption');
  info.setAttribute('aria-live', 'polite');
  const change = step => {
    index = (index + photos.length + step) % photos.length;
    photo.src = photos[index].url;
    photo.alt = photos[index].label;
    info.textContent = (index + 1) + ' / ' + photos.length;
  };
  const controls = create('div');
  controls.className = 'photo-controls';
  const previous = button('←', () => change(-1));
  const next = button('→', () => change(1));
  previous.setAttribute('aria-label', 'Предыдущее фото');
  next.setAttribute('aria-label', 'Следующее фото');
  previous.className = next.className = 'round-vote';
  controls.append(previous, info, next);
  gallery.append(photo, controls);
  change(0);
  return gallery;
}

let materialRequest;
function openMaterials(candidate) {
  materialRequest = new AbortController();
  document.querySelector('#material-title').textContent = candidate.name;
  const photos = [];
  for (const item of candidate.materials) {
    if (item.type === 'photo') photos.push(item);
    else if (item.type === 'audio') materialItems.append(audioPlayer(item, materialRequest.signal));
    else {
      const anchor = create('a', item.label);
      anchor.href = item.url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      materialItems.append(anchor);
    }
  }
  if (photos.length) materialItems.append(photoGallery(photos));
  dialog.showModal();
}
dialog.addEventListener('close', () => {
  for (const audio of materialItems.querySelectorAll('audio')) audio.pause();
  materialRequest?.abort();
  materialItems.replaceChildren();
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function buildCard(round) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.id = 'round-' + round.id;
  card.classList.toggle('round-featured', Boolean(round.featured));
  const heading = card.querySelector('.round-title');
  heading.id = card.id + '-title';
  card.setAttribute('aria-labelledby', heading.id);
  if (round.id === 'discovery') {
    heading.append(create('span', 'НедоОткрытие'), create('span', 'года'));
  } else {
    const title = image('figma/title-' + round.id + '.svg', round.title);
    title.className = 'round-title-art';
    heading.append(title);
  }

  const carousel = card.querySelector('.round-carousel');
  const brackets = card.querySelector('.round-brackets');
  const name = card.querySelector('.candidate-name');
  const vote = card.querySelector('.round-vote');
  const material = card.querySelector('.round-material');
  const empty = card.querySelector('.empty-category');
  const status = card.querySelector('.local-status');
  const size = round.candidates.length;
  let index = Math.max(0, round.candidates.findIndex(candidate => candidate.id === ballot.choice(round.id)));
  let drag;
  carousel.classList.toggle('is-draggable', size > 1);

  function move(step) {
    const previous = new Map(Array.from(carousel.children, portrait => [
      portrait.dataset.nominee, portrait.getBoundingClientRect(),
    ]));
    carousel.style.translate = '';
    index = (index + step + size) % size;
    render();
    if (reducedMotion.matches) return;
    for (const portrait of carousel.children) {
      const before = previous.get(portrait.dataset.nominee);
      const after = portrait.getBoundingClientRect();
      const offset = before ? before.left - after.left + (before.width - after.width) / 2 : Math.sign(step) * after.width / 2;
      const scale = before ? before.width / after.width : 0.85;
      portrait.animate([
        { translate: offset + 'px', scale, opacity: before ? 1 : 0 },
        { translate: '0px', scale: 1, opacity: 1 },
      ], { duration: 420, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }
  }

  function render() {
    const candidate = round.candidates[index];
    carousel.replaceChildren();
    carousel.hidden = !candidate;
    brackets.hidden = !candidate;
    name.hidden = vote.hidden = !candidate;
    empty.hidden = Boolean(candidate);
    material.hidden = !candidate?.materials?.length;
    if (!candidate) return;
    const slots = size === 1 ? [0] : size === 2 ? [0, 1] : size === 3 ? [-1, 0, 1] : [-1, 0, 1, 2];
    for (const slot of slots) {
      const nominee = round.candidates[(index + slot + size) % size];
      const portrait = slot === 0 ? create('div') : button('', () => {
        move(slot);
        carousel.focus({ preventScroll: true });
      });
      if (slot !== 0) portrait.setAttribute('aria-label', 'Выбрать: ' + nominee.name);
      portrait.className = 'portrait portrait-slot-' + slot;
      portrait.dataset.nominee = nominee.id;
      portrait.append(image(nominee.avatar));
      carousel.append(portrait);
    }
    name.textContent = candidate.name;
    updateVote();
  }

  function updateVote() {
    const candidate = round.candidates[index];
    if (!candidate) return;
    const chosen = ballot.choice(round.id) === candidate.id;
    vote.disabled = !ballot.available();
    vote.textContent = chosen ? 'Отменить голос' : 'Отдать голос';
    vote.setAttribute('aria-pressed', String(chosen));
    status.textContent = chosen ? 'Выбран: ' + candidate.name : 'Номинант: ' + candidate.name;
  }
  updateControls.push(updateVote);

  carousel.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || size < 2) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  carousel.addEventListener('pointerdown', event => {
    if (size < 2 || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, start: event.clientX, x: event.clientX, time: event.timeStamp, speed: 0, active: false };
  });
  window.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const offset = event.clientX - drag.start;
    if (!drag.active && Math.abs(offset) < 7) return;
    if (!drag.active) {
      drag.active = true;
      carousel.setPointerCapture(event.pointerId);
      carousel.classList.add('is-dragging');
    }
    drag.speed = 0.4 * drag.speed + 0.6 * (event.clientX - drag.x) / Math.max(8, event.timeStamp - drag.time);
    drag.x = event.clientX;
    drag.time = event.timeStamp;
    const limit = carousel.clientWidth * 0.35;
    carousel.style.translate = limit * Math.tanh(offset / limit) + 'px';
  });
  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const gesture = drag;
    drag = null;
    if (!gesture.active) return;
    carousel.classList.remove('is-dragging');
    const speed = event.timeStamp - gesture.time < 90 ? gesture.speed : 0;
    const projected = gesture.x - gesture.start + speed * 140;
    const slotWidth = carousel.clientWidth * 0.27;
    const steps = Math.min(size - 1, 2, Math.round(Math.abs(projected) / slotWidth));
    move(event.type === 'pointerup' ? -Math.sign(projected) * steps : 0);
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  vote.addEventListener('click', async () => {
    const candidate = round.candidates[index];
    const casting = ballot.choice(round.id) !== candidate.id;
    const saved = await ballot.save(round.id, casting ? candidate.id : null);
    if (saved && casting && round.candidates[index] === candidate && !reducedMotion.matches) {
      for (const animation of brackets.getAnimations()) animation.cancel();
      brackets.animate([{ rotate: '0deg' }, { rotate: '360deg' }], {
        duration: 690, easing: 'cubic-bezier(.45, 0, .25, 1)',
      });
    }
  });
  material.addEventListener('click', () => openMaterials(round.candidates[index]));
  render();
  return card;
}

for (const round of categories) {
  const card = buildCard(round);
  const link = create('a', round.title);
  link.href = '#' + card.id;
  const row = create('li');
  row.append(link);
  list.append(row);
  cards.append(card);
}
