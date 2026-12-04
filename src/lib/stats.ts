import type { Msg, Nomination, Period, PersonStats, PreparedChat, Stats } from './types';
import { countTender, emojisOf, isLaugh, isMeaningful, tokenize } from './words';

/** Пауза, после которой считаем, что начался новый разговор. */
export const CONVO_GAP = 6 * 3600_000;
/** Ответ позже этого уже не «ответ», а новое сообщение. */
export const REPLY_CAP = 12 * 3600_000;
/** Смех в течение этого времени после чужого сообщения засчитываем автору того сообщения. */
export const LAUGH_WINDOW = 10 * 60_000;

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

function top<K>(m: Map<K, number>, n: number): [K, number][] {
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

function inc<K>(m: Map<K, number>, k: K, by = 1) {
  m.set(k, (m.get(k) ?? 0) + by);
}

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function preview(text: string, max = 140): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? flat.slice(0, max - 1).trimEnd() + '…' : flat;
}

export function inPeriod(year: number, p: Period) {
  return p === 'all' || year === p;
}

/** Год по умолчанию: текущий, если в нём есть сообщения, иначе последний год с сообщениями. */
export function defaultPeriod(years: number[], now = new Date()): Period {
  if (!years.length) return 'all';
  const y = now.getFullYear();
  return years.includes(y) ? y : years[years.length - 1];
}

export function computeStats(chat: PreparedChat, period: Period): Stats {
  const msgs: Msg[] = chat.messages.filter((m) => inPeriod(m.year, period));
  const n = chat.people.length;

  const per = chat.people.map(
    (p, idx): PersonStats & { _replies: number[]; _first: number[]; _words: Map<string, number>; _emoji: Map<string, number> } => ({
      idx,
      name: p.name,
      messages: 0,
      words: 0,
      avgWords: 0,
      voiceCount: 0,
      voiceSeconds: 0,
      roundCount: 0,
      stickers: 0,
      photos: 0,
      videos: 0,
      gifs: 0,
      forwarded: 0,
      starts: 0,
      lastWord: 0,
      medianReplySec: null,
      medianFirstReplySec: null,
      replies: 0,
      laughs: 0,
      laughsCaused: 0,
      night: 0,
      reactionsReceived: 0,
      love: 0,
      thanks: 0,
      sorry: 0,
      topWords: [],
      topEmoji: [],
      signatureWord: null,
      _replies: [],
      _first: [],
      _words: new Map(),
      _emoji: new Map(),
    }),
  );

  const heatmap = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  const words = new Map<string, number>();
  const emoji = new Map<string, number>();
  const stickers = new Map<string, number>();
  const reactions = new Map<string, number>();
  const perDay = new Map<number, number>();
  const dayWords = new Map<number, Map<string, number>>();
  const timeline = new Map<number, number>();

  let totalWords = 0;
  let conversations = 0;
  let longestMessage: Stats['longestMessage'] = null;
  let firstMessage: Stats['firstMessage'] = null;
  let lastMessage: Stats['lastMessage'] = null;
  let longestSilence: Stats['longestSilence'] = null;

  let prev: Msg | null = null;
  let convoStart: Msg | null = null;
  let answered = new Set<number>();
  for (const m of msgs) {
    const p = per[m.author];
    p.messages++;
    heatmap[m.dow][m.hour]++;
    if (m.hour < 6) p.night++;
    inc(perDay, m.day);
    inc(timeline, period === 'all' ? m.year : m.month);

    switch (m.kind) {
      case 'voice':
        p.voiceCount++;
        p.voiceSeconds += m.duration;
        break;
      case 'round':
        p.roundCount++;
        break;
      case 'sticker':
        p.stickers++;
        if (m.stickerEmoji) inc(stickers, m.stickerEmoji);
        break;
      case 'photo':
        p.photos++;
        break;
      case 'video':
        p.videos++;
        break;
      case 'gif':
        p.gifs++;
        break;
    }
    for (const r of m.reactions) {
      inc(reactions, r.emoji, r.count);
      p.reactionsReceived += r.count;
    }

    // Разговоры и ответы
    if (!prev || m.t - prev.t >= CONVO_GAP) {
      conversations++;
      p.starts++;
      if (prev) per[prev.author].lastWord++;
      convoStart = m;
      answered = new Set([m.author]);
    } else if (convoStart && !answered.has(m.author)) {
      answered.add(m.author);
      p._first.push((m.t - convoStart.t) / 1000);
    }
    if (prev) {
      const gap = m.t - prev.t;
      if (prev.author !== m.author && gap < REPLY_CAP) {
        p._replies.push(gap / 1000);
        p.replies++;
      }
      const hours = gap / 3600_000;
      if (!longestSilence || hours > longestSilence.hours) longestSilence = { hours, from: prev.t, to: m.t };
    }

    if (m.forwarded) {
      p.forwarded++;
      prev = m;
      continue;
    }

    // Текст
    if (m.text) {
      const toks = tokenize(m.text);
      p.words += toks.length;
      totalWords += toks.length;
      if (!firstMessage && toks.length) firstMessage = { t: m.t, author: m.author, text: preview(m.text) };
      if (toks.length) lastMessage = { t: m.t, author: m.author, text: m.text };
      if (toks.length && (!longestMessage || toks.length > longestMessage.words)) {
        longestMessage = { t: m.t, author: m.author, words: toks.length, preview: preview(m.text, 90) };
      }
      let dw = dayWords.get(m.day);
      if (!dw) dayWords.set(m.day, (dw = new Map()));
      for (const tk of toks) {
        if (!isMeaningful(tk)) continue;
        inc(words, tk);
        inc(p._words, tk);
        inc(dw, tk);
      }
      for (const e of emojisOf(m.text)) {
        inc(emoji, e);
        inc(p._emoji, e);
      }
      const t = countTender(toks);
      p.love += t.love;
      p.thanks += t.thanks;
      p.sorry += t.sorry;
      if (isLaugh(m.text, toks)) {
        p.laughs++;
        // Кого смешат: ищем последнее чужое сообщение в окне
        if (prev && m.t - prev.t <= LAUGH_WINDOW) {
          const target = prev.author !== m.author ? prev : null;
          if (target) per[target.author].laughsCaused++;
        }
      }
    }
    prev = m;
  }
  if (prev && msgs.length) per[prev.author].lastWord++;

  // Пост-обработка по людям
  for (const p of per) {
    p.medianReplySec = median(p._replies);
    p.medianFirstReplySec = p._first.length >= 3 ? median(p._first) : null;
    const textMsgs = p.messages - p.voiceCount - p.roundCount - p.stickers - p.photos - p.videos - p.gifs - p.forwarded;
    p.avgWords = textMsgs > 0 ? p.words / textMsgs : 0;
    p.topWords = top(p._words, 10);
    p.topEmoji = top(p._emoji, 5);
    // «Своё слово»: часто у этого человека и редко у остальных
    let best: string | null = null,
      bestScore = 0;
    for (const [w, c] of p._words) {
      if (c < 4) continue;
      const total = words.get(w) ?? c;
      const share = c / total;
      if (n > 1 && share < 0.6) continue;
      const score = c * share * share;
      if (score > bestScore) {
        bestScore = score;
        best = w;
      }
    }
    p.signatureWord = best;
  }

  // Дни: активность, серия, рекорд
  const days = [...perDay.keys()].sort((a, b) => a - b);
  let longestStreak: Stats['longestStreak'] = null;
  let busiestDay: Stats['busiestDay'] = null;
  if (days.length) {
    let start = days[0],
      run = 1;
    longestStreak = { days: 1, from: start, to: start };
    for (let i = 1; i < days.length; i++) {
      if (days[i] === days[i - 1] + 1) run++;
      else {
        run = 1;
        start = days[i];
      }
      if (run > longestStreak.days) longestStreak = { days: run, from: start, to: days[i] };
    }
    for (const [d, c] of perDay) {
      if (!busiestDay || c > busiestDay.count || (c === busiestDay.count && d < busiestDay.day)) busiestDay = { day: d, count: c, topWord: null };
    }
    if (busiestDay) busiestDay.topWord = top(dayWords.get(busiestDay.day) ?? new Map(), 1)[0]?.[0] ?? null;
  }

  // Часы
  const byHour = new Array<number>(24).fill(0);
  for (const row of heatmap) row.forEach((v, h) => (byHour[h] += v));
  const peakHour = byHour.indexOf(Math.max(...byHour));
  const nightShare = msgs.length ? byHour.slice(0, 6).reduce((a, b) => a + b, 0) / msgs.length : 0;

  // Таймлайн
  const timelineArr =
    period === 'all'
      ? chat.years.map((y) => ({ label: String(y), count: timeline.get(y) ?? 0 }))
      : MONTHS.map((label, i) => ({ label, count: timeline.get(i) ?? 0 }));

  const calls = chat.calls.filter((c) => inPeriod(c.year, period));
  const people = per
    .map(({ _replies, _first, _words, _emoji, ...rest }) => rest as PersonStats)
    .filter((p) => p.messages > 0)
    .sort((a, b) => b.messages - a.messages);

  const sum = (k: keyof PersonStats) => people.reduce((a, p) => a + (p[k] as number), 0);

  const stats: Stats = {
    chatName: chat.name,
    isGroup: chat.isGroup,
    period,
    years: chat.years,
    people,
    totals: {
      messages: msgs.length,
      words: totalWords,
      voiceSeconds: sum('voiceSeconds'),
      voiceCount: sum('voiceCount'),
      roundCount: sum('roundCount'),
      stickers: sum('stickers'),
      photos: sum('photos'),
      videos: sum('videos'),
      gifs: sum('gifs'),
      activeDays: days.length,
      spanDays: days.length ? days[days.length - 1] - days[0] + 1 : 0,
      calls: calls.length,
      callSeconds: calls.reduce((a, c) => a + c.seconds, 0),
      conversations,
    },
    heatmap,
    timeline: timelineArr,
    peakHour,
    nightShare,
    busiestDay,
    longestStreak,
    longestSilence,
    firstMessage,
    lastMessage: lastMessage ? { ...lastMessage, text: preview(lastMessage.text) } : null,
    longestMessage,
    topWords: top(words, 15),
    topEmoji: top(emoji, 8),
    topStickers: top(stickers, 5),
    topReactions: top(reactions, 5),
    nominations: [],
  };
  stats.nominations = nominate(stats);
  return stats;
}

function fmtCount(n: number, one: string, few: string, many: string) {
  return `${n.toLocaleString('ru-RU')} ${plural(n, one, few, many)}`;
}

export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100,
    b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

/** Номинации для групп: у каждого поля свой победитель, если есть кого награждать. */
export function nominate(s: Stats): Nomination[] {
  if (!s.isGroup || s.people.length < 3) return [];
  const out: Nomination[] = [];
  const active = s.people.filter((p) => p.messages >= Math.max(20, s.totals.messages * 0.02));
  const pick = (
    key: string,
    title: string,
    pool: PersonStats[],
    score: (p: PersonStats) => number,
    value: (p: PersonStats) => string,
  ) => {
    let best: PersonStats | null = null;
    for (const p of pool) if (score(p) > 0 && (!best || score(p) > score(best))) best = p;
    if (best) out.push({ key, title, person: best.idx, value: value(best) });
  };

  pick('flood', 'Главный флудер', s.people, (p) => p.messages, (p) => fmtCount(p.messages, 'сообщение', 'сообщения', 'сообщений'));
  pick('voice', 'Король голосовых', s.people, (p) => p.voiceSeconds, (p) => fmtCount(Math.round(p.voiceSeconds / 60), 'минута', 'минуты', 'минут') + ' голосом');
  pick('night', 'Ночной житель', active, (p) => p.night / p.messages, (p) => `${Math.round((p.night / p.messages) * 100)}% сообщений с полуночи до шести`);
  pick('sticker', 'Стикерный маньяк', s.people, (p) => p.stickers, (p) => fmtCount(p.stickers, 'стикер', 'стикера', 'стикеров'));
  pick('writer', 'Писатель', active, (p) => p.avgWords, (p) => `${p.avgWords.toFixed(1).replace('.', ',')} слова в среднем на сообщение`);
  pick('funny', 'Главный юморист', s.people, (p) => p.laughsCaused, (p) => `чат смеялся ${fmtCount(p.laughsCaused, 'раз', 'раза', 'раз')}`);
  pick('starter', 'Заводила', s.people, (p) => p.starts, (p) => `первое сообщение в ${fmtCount(p.starts, 'разговоре', 'разговорах', 'разговорах')}`);
  pick('star', 'Звезда реакций', s.people, (p) => p.reactionsReceived, (p) => fmtCount(p.reactionsReceived, 'реакция', 'реакции', 'реакций'));
  return out;
}
