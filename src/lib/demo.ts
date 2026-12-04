// Выдуманные чаты для кнопки «Посмотреть на примере». Генерируются детерминированно,
// поэтому в сборку не нужно класть мегабайты JSON, а демо у всех одинаковое.
import { textFor, type Locale } from './i18n';
import type { RawChat, RawMessage } from './types';

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rand = () => number;
const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];

interface Persona {
  id: string;
  name: string;
  /** Вес «сколько пишет». */
  talk: number;
  /** Часы, в которые человек живёт, с весами. */
  hours: number[];
  voice: number;
  sticker: number;
  photo: number;
  laughs: number;
  lines: readonly string[];
  emoji?: readonly string[];
  /** Множитель паузы перед сообщением этого человека. */
  pace?: number;
}

const COMMON = [
  'привет', 'ты где', 'скоро буду', 'ну как ты', 'го вечером', 'я дома', 'спишь?', 'смотри что нашёл',
  'это гениально', 'не могу, работаю', 'давай завтра', 'купи хлеба', 'кот опять орёт', 'шаурма или пицца?',
  'шаурма конечно', 'я уже заказал шаурму', 'видел новую серию?', 'не спойлери', 'дедлайн горит',
  'пятница наконец', 'погода мерзкая', 'дождь третий день', 'чай с лимоном спасает', 'скинь фотки',
  'сессия скоро', 'опять понедельник', 'кино в субботу?', 'я за', 'на автобус опоздал', 'созвонимся?',
  'кот уронил кружку', 'смотри мем', 'тупо гениально', 'вот это поворот', 'жиза', 'спасибо', 'спасибо большое',
  'прости, проспал', 'извини, не видел', 'люблю тебя', 'скучаю', 'доброе утро', 'спокойной ночи',
];

const COMMON_EN = [
  'hey', 'where are you', 'be there soon', 'how are you', 'free tonight', "I'm home", 'still awake?', 'look what I found',
  "that's brilliant", "can't, I'm working", "let's do tomorrow", 'get some bread', 'the cat is yelling again', 'tacos or pizza?',
  'tacos obviously', 'already ordered tacos', 'seen the new episode?', 'no spoilers', 'deadline panic',
  'finally Friday', 'weather is awful', 'rain for three days', 'lemon tea saves the day', 'send pics',
  'exams soon', 'Monday again', 'movie on Saturday?', "I'm in", 'missed the bus', 'want to call?',
  'the cat knocked over my mug', 'look at this meme', 'actually brilliant', 'what a twist', 'same', 'thanks', 'thanks so much',
  'sorry, I overslept', "sorry, didn't see it", 'love you', 'miss you', 'good morning', 'good night',
];

const LAUGHS_EN = ['hahaha', 'hahahahaha', 'haha', 'lol', 'haha 😂', '😂😂😂', 'lmao', '🤣'];
const LAUGHS = ['ахахах', 'ахахахахах', 'хахаха', 'ору', 'ахах 😂', '😂😂😂', 'ахпхахпах', '🤣'];
const EMOJI_TAILS = ['', '', '', '', ' ❤️', ' 🥺', ' 🔥', ' 😭', ' 🙈', ' ✨', ' 😴', ' 🐱'];
const STICKERS = ['🐱', '😂', '❤️', '👍', '😭', '🔥', '🥺', '🤡', '💀', '🐱', '🐱'];
const REACTIONS = ['❤', '👍', '😁', '🔥', '🤣', '😢', '🤡'];

const night = [9, 8, 6, 4, 2, 0, 0, 0, 0, 1, 2, 3, 4, 4, 4, 4, 5, 5, 6, 7, 8, 9, 10, 10];
const day = [0, 0, 0, 0, 0, 0, 1, 4, 6, 6, 6, 5, 6, 6, 5, 5, 6, 7, 8, 8, 7, 5, 3, 1];
const office = [0, 0, 0, 0, 0, 0, 0, 2, 4, 7, 8, 8, 6, 8, 8, 7, 6, 5, 4, 4, 3, 2, 1, 0];

function weighted(r: Rand, w: number[]): number {
  const s = w.reduce((a, b) => a + b, 0);
  let x = r() * s;
  for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return i;
  return w.length - 1;
}

const pad = (n: number) => String(n).padStart(2, '0');
function fmt(t: number) {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

function generate(opts: {
  locale: Locale;
  seed: number;
  name: string;
  type: string;
  people: Persona[];
  from: number;
  to: number;
  convosPerDay: number;
  calls?: boolean;
}): RawChat {
  const r = rng(opts.seed);
  const t = textFor(opts.locale);
  const common = t(COMMON, COMMON_EN);
  const laughs = t(LAUGHS, LAUGHS_EN);
  const photoText = t('смотри', 'look');
  const messages: RawMessage[] = [];
  let id = 1;
  const totalTalk = opts.people.map((p) => p.talk);

  for (let dayT = opts.from; dayT < opts.to; dayT += 86_400_000) {
    const d = new Date(dayT);
    const month = d.getUTCMonth();
    // Летом пишут меньше, в ноябре–декабре больше; иногда пропуск дня
    const season = [1.1, 1, 1, 0.9, 0.9, 0.7, 0.55, 0.6, 0.95, 1.1, 1.25, 1.3][month];
    if (r() < 0.06) continue;
    const convos = Math.round(opts.convosPerDay * season * (0.4 + r() * 1.2));
    for (let c = 0; c < convos; c++) {
      const starter = opts.people[weighted(r, totalTalk)];
      const hour = weighted(r, starter.hours);
      let t = dayT + hour * 3600_000 + Math.floor(r() * 3600_000);
      const len = 3 + Math.floor(r() * r() * 40);
      let author = starter;
      for (let k = 0; k < len; k++) {
        const base: RawMessage = { id: id++, type: 'message', date: fmt(t), date_unixtime: String(Math.floor(t / 1000)), from: author.name, from_id: author.id };
        const roll = r();
        let m: RawMessage;
        if (roll < author.voice) m = { ...base, media_type: 'voice_message', duration_seconds: 4 + Math.floor(r() * r() * 160), text: '' };
        else if (roll < author.voice + author.sticker) m = { ...base, media_type: 'sticker', sticker_emoji: pick(r, STICKERS), text: '' };
        else if (roll < author.voice + author.sticker + author.photo) m = { ...base, photo: '(File not included)', text: r() < 0.3 ? photoText : '' };
        else if (roll < author.voice + author.sticker + author.photo + author.laughs && k > 0) m = { ...base, text: pick(r, laughs) };
        else if (roll > 0.995) m = { ...base, media_type: 'video_message', duration_seconds: 10 + Math.floor(r() * 50), text: '' };
        else {
          const line = r() < 0.55 ? pick(r, author.lines) : pick(r, common);
          const tail = author.emoji && r() < 0.25 ? ' ' + pick(r, author.emoji) : pick(r, EMOJI_TAILS);
          m = { ...base, text: line + tail };
        }
        if (r() < 0.07) m.reactions = [{ type: 'emoji', emoji: pick(r, REACTIONS), count: 1 + Math.floor(r() * (opts.people.length > 2 ? 4 : 1)) }];
        messages.push(m);

        // следующий автор: в личке чаще чередуются, в группе — кто угодно
        if (opts.people.length === 2) author = r() < 0.62 ? opts.people.find((p) => p !== author)! : author;
        else author = opts.people[weighted(r, totalTalk)];
        t += Math.floor((5_000 + r() * r() * 900_000) * (author.pace ?? 1));
      }
      if (opts.calls && r() < 0.05) {
        const caller = pick(r, opts.people);
        messages.push({ id: id++, type: 'service', date: fmt(t + 60_000), actor: caller.name, actor_id: caller.id, action: 'phone_call', duration_seconds: 60 + Math.floor(r() * 3000) });
      }
    }
  }
  messages.sort((a, b) => a.date.localeCompare(b.date));
  return { name: opts.name, type: opts.type, id: opts.seed, messages };
}

const FROM = Date.UTC(2025, 8, 1);
const TO = Date.UTC(2026, 10, 1);

export function demoPersonal(locale: Locale = 'ru'): RawChat {
  const t = textFor(locale);
  return generate({
    locale,
    seed: 2026,
    name: t('Лиза', 'Lisa'),
    type: 'personal_chat',
    from: FROM,
    to: TO,
    convosPerDay: 3.2,
    calls: true,
    people: [
      {
        id: 'user1001', name: t('Лиза', 'Lisa'), talk: 1, pace: 1.6, hours: day, voice: 0.09, sticker: 0.06, photo: 0.04, laughs: 0.08,
        emoji: ['🐱', '🥺', '❤️', '🐱'],
        lines: t(
          ['кот спит на моей куртке', 'я записала голосовое, послушай', 'смотри какой закат', 'купила новый чай', 'хочу в отпуск', 'пошли гулять', 'ты лучший', 'люблю тебя', 'мой кот гений', 'опять сериал до ночи'],
          ['the cat is asleep on my jacket', 'listen to my voice note', 'look at that sunset', 'got some new tea', 'I need a vacation', "let's go for a walk", "you're the best", 'love you', 'my cat is a genius', 'another late-night TV marathon'],
        ),
      },
      {
        id: 'user1002', name: t('Макс', 'Max'), talk: 1.15, pace: 0.7, hours: night, voice: 0.015, sticker: 0.1, photo: 0.03, laughs: 0.12,
        emoji: ['💀', '😴', '🔥'],
        lines: t(
          ['не сплю', 'катка до утра', 'я в рейде', 'дедлайн горит', 'код не компилится', 'шаурма спасёт', 'ещё одну серию и спать', 'кто придумал понедельники', 'задеплоил в пятницу', 'всё упало'],
          ['wide awake', 'gaming until sunrise', "I'm in a raid", 'deadline panic', "the code won't compile", 'tacos will save us', 'one more episode then bed', 'who invented Mondays', 'deployed on Friday', 'everything is down'],
        ),
      },
    ],
  });
}

export function demoGroup(locale: Locale = 'ru'): RawChat {
  const t = textFor(locale);
  const mk = (id: number, name: string, talk: number, hours: number[], voice: number, sticker: number, laughs: number, lines: string[]): Persona => ({
    id: `user${id}`, name, talk, hours, voice, sticker, photo: 0.03, laughs, lines,
  });
  return generate({
    locale,
    seed: 4242,
    name: t('Пятничные шашлыки', 'Friday BBQ'),
    type: 'private_supergroup',
    from: FROM,
    to: TO,
    convosPerDay: 2.4,
    people: [
      mk(2001, t('Артём', 'Alex'), 1.6, day, 0.02, 0.05, 0.08, t(['кто в пятницу', 'я беру мясо', 'угли на мне', 'опять дождь обещают', 'го на дачу', 'кто должен за прошлый раз'], ["who's in for Friday", "I'll bring burgers", 'charcoal is on me', 'rain in the forecast again', "let's do it at the cabin", 'who still owes from last time'])),
      mk(2002, t('Даша', 'Dana'), 1, office, 0.14, 0.03, 0.06, t(['записала голосовое', 'короче слушайте', 'я опоздаю', 'кто возьмёт мангал', 'я торт сделаю'], ['sent a voice note', 'okay listen', "I'll be late", "who's bringing the grill", "I'll bake a cake"])),
      mk(2003, t('Гоша', 'George'), 0.8, night, 0.01, 0.25, 0.15, t(['ору', 'ахахах кто это', 'мем дня', 'я проспал', 'кто не спит'], ['lmao', 'hahaha who is that', 'meme of the day', 'I overslept', 'anyone still awake'])),
      mk(2004, t('Серёга', 'Sam'), 0.5, office, 0.02, 0.02, 0.04, t(['написал длинное сообщение потому что у меня есть мнение по поводу маршрута и я считаю что ехать надо через объезд, там пробок меньше', 'план такой', 'по пунктам', 'итак'], ['I wrote a long message because I have opinions about this route and we should take the bypass to avoid the traffic near town', "here's the plan", 'point by point', 'so anyway'])),
      mk(2005, t('Катя', 'Kate'), 0.7, day, 0.03, 0.07, 0.18, t(['фото с прошлых шашлыков', 'я с вами', 'вы лучшие', 'ахах ну вы даёте', 'беру салат'], ['photos from the last BBQ', "I'm coming", "you're the best", 'haha you guys', "I'll bring salad"])),
    ],
  });
}
