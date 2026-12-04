import { plural } from './stats';
import type { Period } from './types';

export const num = (n: number) => Math.round(n).toLocaleString('ru-RU');

export function count(n: number, one: string, few: string, many: string) {
  return `${num(n)} ${plural(Math.round(n), one, few, many)}`;
}

const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS_NOM = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const DOW = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];

export const monthName = (i: number) => MONTHS_NOM[i];
export const dowName = (i: number) => DOW[i];

/** Номер дня с эпохи → «14 марта» (+ год, если нужно). */
export function dayLabel(day: number, withYear = false) {
  const d = new Date(day * 86_400_000);
  return `${d.getUTCDate()} ${MONTHS_GEN[d.getUTCMonth()]}${withYear ? ' ' + d.getUTCFullYear() : ''}`;
}

export function tsLabel(t: number, withYear = true) {
  const d = new Date(t);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${d.getUTCDate()} ${MONTHS_GEN[d.getUTCMonth()]}${withYear ? ' ' + d.getUTCFullYear() : ''}, ${hh}:${mm}`;
}

export function clock(t: number) {
  const d = new Date(t);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

/** Секунды → «2 мин 49 с», «6 ч 39 мин», «3 дня 4 ч». */
export function duration(sec: number): string {
  sec = Math.round(sec);
  if (sec < 60) return `${sec} с`;
  const m = Math.floor(sec / 60);
  if (m < 60) {
    const s = sec % 60;
    return s && m < 10 ? `${m} мин ${s} с` : `${m} мин`;
  }
  const h = Math.floor(m / 60);
  if (h < 48) {
    const mm = m % 60;
    return mm ? `${h} ч ${mm} мин` : `${h} ч`;
  }
  const d = Math.floor(h / 24);
  const hh = h % 24;
  return `${count(d, 'день', 'дня', 'дней')}${hh ? ` ${hh} ч` : ''}`;
}

export const periodLabel = (p: Period) => (p === 'all' ? 'за всё время' : `за ${p}`);

export const pct = (x: number) => `${Math.round(x * 100)}%`;
