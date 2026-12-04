import type { Locale } from './i18n';

const nouns = {
  chat: [['чат', 'чата', 'чатов'], ['chat', 'chats']],
  message: [['сообщение', 'сообщения', 'сообщений'], ['message', 'messages']],
  participant: [['участник', 'участника', 'участников'], ['participant', 'participants']],
  word: [['слово', 'слова', 'слов'], ['word', 'words']],
  page: [['страница', 'страницы', 'страниц'], ['page', 'pages']],
  day: [['день', 'дня', 'дней'], ['day', 'days']],
  conversation: [['разговор', 'разговора', 'разговоров'], ['conversation', 'conversations']],
  inConversation: [['разговоре', 'разговорах', 'разговорах'], ['conversation', 'conversations']],
  time: [['раз', 'раза', 'раз'], ['time', 'times']],
  minute: [['минута', 'минуты', 'минут'], ['minute', 'minutes']],
  sticker: [['стикер', 'стикера', 'стикеров'], ['sticker', 'stickers']],
  video: [['кружочек', 'кружочка', 'кружочков'], ['video message', 'video messages']],
  call: [['звонок', 'звонка', 'звонков'], ['call', 'calls']],
  reaction: [['реакция', 'реакции', 'реакций'], ['reaction', 'reactions']],
} as const;

type Noun = keyof typeof nouns;
const DAY_MS = 86_400_000;

export function createFormat(locale: Locale) {
  const lang = locale === 'ru' ? 'ru-RU' : 'en-US';
  const russian = locale === 'ru';
  const digits = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const plural = new Intl.PluralRules(lang);
  const date = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const dateWithYear = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const month = new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' });
  const monthShort = new Intl.DateTimeFormat(lang, { month: 'narrow', timeZone: 'UTC' });
  const weekday = new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' });
  const shortDays = russian ? ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

  const num = (n: number) => digits.format(Math.round(n));
  const noun = (n: number, key: Noun) => {
    const [ru, en] = nouns[key];
    const form = plural.select(Math.round(n));
    return russian ? ru[form === 'one' ? 0 : form === 'few' ? 1 : 2] : en[form === 'one' ? 0 : 1];
  };
  const count = (n: number, key: Noun) => `${num(n)} ${noun(n, key)}`;
  const dayLabel = (day: number) => date.format(day * DAY_MS);
  const tsLabel = (time: number) => {
    const d = new Date(time);
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `${dateWithYear.format(d)}, ${hh}:${mm}`;
  };

  function duration(seconds: number) {
    const sec = Math.round(seconds);
    const s = russian ? 'с' : 's';
    const min = russian ? 'мин' : 'min';
    const hr = russian ? 'ч' : 'h';
    if (sec < 60) return `${sec} ${s}`;
    const minutes = Math.floor(sec / 60);
    if (minutes < 60) {
      const rest = sec % 60;
      return rest && minutes < 10 ? `${minutes} ${min} ${rest} ${s}` : `${minutes} ${min}`;
    }
    const hours = Math.floor(minutes / 60);
    if (hours < 48) {
      const rest = minutes % 60;
      return rest ? `${hours} ${hr} ${rest} ${min}` : `${hours} ${hr}`;
    }
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    return `${count(days, 'day')}${rest ? ` ${rest} ${hr}` : ''}`;
  }

  return {
    num, noun, count, dayLabel, tsLabel, shortDays, duration,
    decimal: (n: number) => decimal.format(n),
    weekday: (day: number) => weekday.format(day * DAY_MS),
    monthName: (i: number) => month.format(Date.UTC(2026, i, 1)),
    monthInitial: (i: number) => monthShort.format(Date.UTC(2026, i, 1)),
  };
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
