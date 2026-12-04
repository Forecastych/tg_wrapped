import type { Stats } from './types';

export type SlideKey =
  | 'intro'
  | 'total'
  | 'share'
  | 'rank'
  | 'starts'
  | 'reply'
  | 'clock'
  | 'timeline'
  | 'day'
  | 'streak'
  | 'words'
  | 'emoji'
  | 'voice'
  | 'laughs'
  | 'tender'
  | 'nominations1'
  | 'nominations2'
  | 'first'
  | 'summary';

export interface SlideDef {
  key: SlideKey;
  bg: string;
  fg: string;
}

const T = {
  violet: ['var(--violet)', 'var(--milk)'],
  lemon: ['var(--lemon)', 'var(--ink)'],
  mint: ['var(--mint)', 'var(--ink)'],
  pink: ['var(--pink)', 'var(--ink)'],
  sky: ['var(--sky)', 'var(--ink)'],
  ink: ['var(--ink)', 'var(--milk)'],
  tangerine: ['var(--tangerine)', 'var(--ink)'],
} as const;

/** Какие слайды показывать: пустые (нет голосовых, нет смеха…) пропускаем. */
export function buildSlides(s: Stats): SlideDef[] {
  const out: [SlideKey, keyof typeof T][] = [];
  const g = s.isGroup;
  const two = s.people.length >= 2;
  out.push(['intro', 'violet']);
  out.push(['total', 'lemon']);
  if (two) out.push([g ? 'rank' : 'share', 'mint']);
  if (two && s.totals.conversations >= 3) out.push(['starts', 'pink']);
  if (s.people.filter((p) => p.replies >= 10 && p.medianReplySec !== null).length >= 2) out.push(['reply', 'sky']);
  out.push(['clock', 'ink']);
  if (s.timeline.filter((x) => x.count > 0).length >= 2) out.push(['timeline', 'tangerine']);
  if (s.busiestDay) out.push(['day', 'lemon']);
  if (s.longestStreak && s.longestStreak.days >= 2) out.push(['streak', 'violet']);
  if (s.topWords.length >= 3) out.push(['words', 'mint']);
  if (s.topEmoji.length || s.topStickers.length) out.push(['emoji', 'pink']);
  if (s.totals.voiceCount || s.totals.roundCount || s.totals.calls) out.push(['voice', 'sky']);
  if (two && s.people.some((p) => p.laughsCaused >= 3)) out.push(['laughs', 'tangerine']);
  if (!g && two && s.people.reduce((a, p) => a + p.love + p.thanks + p.sorry, 0) >= 5) out.push(['tender', 'pink']);
  if (s.nominations.length) out.push(['nominations1', 'ink']);
  if (s.nominations.length > 4) out.push(['nominations2', 'violet']);
  if (s.firstMessage) out.push(['first', 'mint']);
  out.push(['summary', 'lemon']);
  return out.map(([key, t]) => ({ key, bg: T[t][0], fg: T[t][1] }));
}
