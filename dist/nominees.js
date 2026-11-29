const avatar = {
  chut17: 'media/avatar-1.jpg',
  psyche: 'media/avatar-2.jpg',
  lazy: 'media/avatar-3.jpg',
  shurshato: 'media/avatar-4.jpg',
  j4: 'media/avatar-5.jpg',
  fanat: 'media/avatar-6.png',
  anyuta: 'media/avatar-7.png',
};
const link = (label, url) => ({ type: 'link', label, url });
const audio = (label, filename) => ({ type: 'audio', label, url: 'media/' + filename });
const photo = (label, filename) => ({ type: 'photo', label, url: 'media/' + filename });
const j4 = { id: 'j4', name: 'J4J4J4', avatar: avatar.j4 };
const lazy = { id: 'lazy', name: 'Lazy', avatar: avatar.lazy };
const fanat = { id: 'fanat', name: 'Fanat_gepatit_c', avatar: avatar.fanat };
const psyche = { id: 'psyche', name: 'Больная психика', avatar: avatar.psyche };

export const categories = [
  { id: 'underground', title: 'Андерграунд года', featured: true, candidates: [j4] },
  { id: 'discovery', title: 'НедоОткрытие года', candidates: [] },
  {
    id: 'music', title: 'Нишевый музыкант года', candidates: [
      { id: 'chut17', name: 'Чуть17', avatar: avatar.chut17, materials: [link('Пост в Telegram', 'https://t.me/restlessflickering111/66')] },
      { ...psyche, materials: [audio('ОчЕнЬсТрАнНыМи', 'ochen-strannymi.mp3'), audio('эми вайнхаус', 'amy-winehouse.mp3')] },
      { id: 'shurshato', name: 'ШуршатоКартон', avatar: avatar.shurshato, materials: [audio('Сны', 'sny.m4a'), audio('Хочется', 'hochetsya.m4a')] },
    ],
  },
  {
    id: 'developer', title: 'Нишевый разработчик года', candidates: [
      { ...j4, name: 'Bliss and lunacy — J4J4J4', materials: [link('Открыть в Roblox', 'https://www.roblox.com/games/118103369278185/Bliss-and-lunacy')] },
      { ...lazy, name: 'Mad TikTok — Lazy', materials: [link('Канал в Telegram', 'https://t.me/welazyteam')] },
    ],
  },
  { id: 'artist', title: 'Нишевый художник года', candidates: [] },
  { id: 'shadowban', title: 'Теневой бан года', candidates: [j4] },
  {
    id: 'style', title: 'Нишевый стиляга года', candidates: [
      { id: 'anyuta', name: 'анюта', avatar: avatar.anyuta, materials: [photo('анюта — фото 1', 'anyuta-1.jpg'), photo('анюта — фото 2', 'anyuta-2.jpg')] },
    ],
  },
  {
    id: 'youtube', title: 'Нишевый ютубер года',
    candidates: [{ ...j4, materials: [link('Канал на YouTube', 'https://www.youtube.com/@j461e2rr')] }],
  },
  {
    id: 'tiktok', title: 'Нишевый Тиктокер года',
    candidates: [{ ...fanat, materials: [link('Профиль в TikTok', 'https://www.tiktok.com/@fanat_gepatit_c')] }],
  },
  { id: 'meme', title: 'Локальный человек-мем года', candidates: [] },
  {
    id: 'project', title: 'НедоПроект года', candidates: [
      { ...j4, name: 'LinkinGram — J4J4J4', materials: [link('LinkinGram в Telegram', 'https://t.me/LinkinGram')] },
      { ...fanat, name: 'TikTokPhase — Fanat_gepatit_c', materials: [link('TikTokPhase в Telegram', 'https://t.me/TikTokPhase')] },
    ],
  },
  { id: 'eblan', title: 'Еблан года', candidates: [j4, fanat] },
  { id: 'boost', title: 'Накрутка года', candidates: [fanat] },
  { id: 'normis', title: 'Нормис года', candidates: [] },
  { id: 'uninteresting', title: '"Неинтересно" года', candidates: [j4, fanat, { ...psyche, name: 'больная психика' }, lazy] },
];
