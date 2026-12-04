import { describe, expect, it } from 'vitest';
import { extractChats, flattenText, listChats, parseWallClock, prepareChat, ExportError } from './parse';
import { computeStats, defaultPeriod } from './stats';
import { createFormat } from './format';
import { isLaughToken, tokenize, isMeaningful } from './words';
import type { RawChat, RawMessage } from './types';

let id = 0;
function msg(date: string, from: 'A' | 'B' | 'C', extra: Partial<RawMessage> = {}): RawMessage {
  const names = { A: 'Аня', B: 'Боря', C: 'Вика' };
  return { id: ++id, type: 'message', date, from: names[from], from_id: `user${from}`, text: '', ...extra };
}

function chat(messages: RawMessage[], type = 'personal_chat'): RawChat {
  return { name: 'Тест', type, id: 1, messages };
}

describe('parse', () => {
  it('читает настенное время без часовых поясов', () => {
    const w = parseWallClock('2025-03-03T23:59:10')!;
    expect(w.year).toBe(2025);
    expect(w.month).toBe(2);
    expect(w.hour).toBe(23);
    expect(w.dow).toBe(0); // 3 марта 2025 — понедельник
  });

  it('склеивает текст из сущностей', () => {
    expect(flattenText(['привет ', { type: 'bold', text: 'мир' }, '!'])).toBe('привет мир!');
    expect(flattenText(undefined)).toBe('');
  });

  it('понимает экспорт одного чата и полный экспорт', () => {
    const one = chat([msg('2025-01-01T10:00:00', 'A', { text: 'хей' })]);
    expect(extractChats(one).chats).toHaveLength(1);
    const full = { personal_information: { user_id: 7 }, chats: { list: [one, { ...one, messages: [] }] } };
    const r = extractChats(full);
    expect(r.chats).toHaveLength(1);
    expect(r.selfId).toBe('user7');
    expect(() => extractChats({ foo: 1 })).toThrow(ExportError);
  });

  it('прячет каналы и сортирует чаты по числу сообщений', () => {
    const a = chat([msg('2025-01-01T10:00:00', 'A')]);
    const b = chat([msg('2025-01-01T10:00:00', 'A'), msg('2025-01-01T10:01:00', 'B')]);
    const ch = { ...chat([msg('2025-01-01T10:00:00', 'A')]), type: 'public_channel' };
    const l = listChats([a, b, ch]);
    expect(l.map((c) => c.index)).toEqual([1, 0]);
  });

  it('собирает звонки из служебных сообщений', () => {
    const c = prepareChat(
      chat([
        msg('2025-01-01T10:00:00', 'A', { text: 'набери' }),
        { id: 99, type: 'service', date: '2025-01-01T10:05:00', actor: 'Боря', actor_id: 'userB', action: 'phone_call', duration_seconds: 600 },
      ]),
    );
    expect(c.calls).toEqual([expect.objectContaining({ seconds: 600 })]);
    expect(c.people.map((p) => p.name)).toEqual(['Аня', 'Боря']);
  });
});

describe('words', () => {
  it('режет ссылки и приводит ё к е', () => {
    expect(tokenize('Ещё https://t.me/x раз ЁЖ')).toEqual(['еще', 'раз', 'еж']);
  });
  it('узнаёт смех', () => {
    for (const t of ['ахах', 'хахаха', 'ахахахах', 'ору', 'хехе', 'haha', 'hahaha', 'lol']) expect(isLaughToken(t)).toBe(true);
    for (const t of ['хах', 'ахти', 'хорошо', 'аха']) expect(isLaughToken(t)).toBe(false);
  });
  it('выкидывает служебные слова', () => {
    expect(isMeaningful('короче')).toBe(false);
    expect(isMeaningful('because')).toBe(false);
    expect(isMeaningful('sunset')).toBe(true);
    expect(isMeaningful('шаурма')).toBe(true);
    expect(isMeaningful('2024')).toBe(false);
  });
  it('formats counts using the selected language', () => {
    const ru = createFormat('ru');
    expect(ru.count(1, 'day')).toBe('1 день');
    expect(ru.count(3, 'day')).toBe('3 дня');
    expect(ru.count(11, 'day')).toBe('11 дней');
    expect(ru.count(21, 'day')).toBe('21 день');

    const en = createFormat('en');
    expect(en.count(1, 'day')).toBe('1 day');
    expect(en.count(21, 'day')).toBe('21 days');
    expect(en.count(1234, 'message')).toBe('1,234 messages');
  });
});

describe('stats', () => {
  const raw = chat([
    msg('2024-12-31T23:00:00', 'A', { text: 'с наступающим' }),
    msg('2025-01-01T10:00:00', 'A', { text: 'привет, шаурма сегодня?' }),
    msg('2025-01-01T10:02:00', 'B', { text: 'ахахах да, шаурма 😂' }),
    msg('2025-01-01T10:03:00', 'B', { media_type: 'voice_message', duration_seconds: 42 }),
    msg('2025-01-01T10:30:00', 'A', { text: 'люблю шаурму', reactions: [{ type: 'emoji', emoji: '❤', count: 1 }] }),
    // новый разговор через сутки
    msg('2025-01-02T12:00:00', 'B', { media_type: 'sticker', sticker_emoji: '🐱' }),
    msg('2025-01-02T12:00:30', 'A', { text: 'спасибо' }),
    // пропуск дня, потом ночное сообщение
    msg('2025-01-04T03:00:00', 'A', { text: 'не спится' }),
  ]);
  const prepared = prepareChat(raw);
  const s = computeStats(prepared, 2025);

  it('фильтрует по году', () => {
    expect(s.totals.messages).toBe(7);
    expect(computeStats(prepared, 'all').totals.messages).toBe(8);
    expect(prepared.years).toEqual([2024, 2025]);
  });

  it('считает людей и медиа', () => {
    const [a, b] = [s.people.find((p) => p.name === 'Аня')!, s.people.find((p) => p.name === 'Боря')!];
    expect(a.messages).toBe(4);
    expect(b.voiceSeconds).toBe(42);
    expect(b.stickers).toBe(1);
    expect(a.love).toBe(1);
    expect(a.thanks).toBe(1);
    expect(a.reactionsReceived).toBe(1);
    expect(s.topStickers).toEqual([['🐱', 1]]);
  });

  it('разговоры, первое и последнее слово', () => {
    expect(s.totals.conversations).toBe(3);
    const a = s.people.find((p) => p.name === 'Аня')!;
    const b = s.people.find((p) => p.name === 'Боря')!;
    expect(a.starts).toBe(2);
    expect(b.starts).toBe(1);
    expect(a.lastWord + b.lastWord).toBe(3);
  });

  it('скорость ответа и кто кого смешит', () => {
    const b = s.people.find((p) => p.name === 'Боря')!;
    const a = s.people.find((p) => p.name === 'Аня')!;
    expect(b.medianReplySec).toBe(120);
    // Боря ответил на начатый Аней разговор через 2 минуты, но разговоров меньше трёх
    expect(b.medianFirstReplySec).toBeNull();
    expect(b.laughs).toBe(1);
    expect(a.laughsCaused).toBe(1);
  });

  it('дни, серия, ночь, слова', () => {
    expect(s.totals.activeDays).toBe(3);
    expect(s.longestStreak?.days).toBe(2);
    expect(s.busiestDay?.count).toBe(4);
    expect(s.busiestDay?.topWord).toBe('шаурма');
    expect(s.nightShare).toBeCloseTo(1 / 7);
    expect(s.topWords[0][0]).toBe('шаурма');
    expect(s.firstMessage?.text).toBe('привет, шаурма сегодня?');
    expect(s.timeline).toHaveLength(12);
    expect(s.timeline[0].count).toBe(7);
  });

  it('личный чат без номинаций, группа с номинациями', () => {
    expect(s.nominations).toEqual([]);
    const g = prepareChat(
      chat(
        [
          ...Array.from({ length: 30 }, (_, i) => msg(`2025-02-01T1${i % 10}:0${i % 6}:00`, 'A', { text: 'много букв в одном сообщении' })),
          ...Array.from({ length: 25 }, (_, i) => msg(`2025-02-02T0${i % 5}:00:00`, 'B', { text: 'ночь' })),
          ...Array.from({ length: 21 }, () => msg('2025-02-03T12:00:00', 'C', { media_type: 'voice_message', duration_seconds: 60 })),
        ],
        'private_supergroup',
      ),
    );
    const gs = computeStats(g, 2025);
    const byKey = Object.fromEntries(gs.nominations.map((x) => [x.key, gs.people.find((p) => p.idx === x.person)!.name]));
    expect(byKey.flood).toBe('Аня');
    expect(byKey.night).toBe('Боря');
    expect(byKey.voice).toBe('Вика');
    expect(byKey.writer).toBe('Аня');
  });

  it('период по умолчанию', () => {
    expect(defaultPeriod([2023, 2024], new Date('2026-05-01'))).toBe(2024);
    expect(defaultPeriod([2025, 2026], new Date('2026-05-01'))).toBe(2026);
    expect(defaultPeriod([])).toBe('all');
  });
});
