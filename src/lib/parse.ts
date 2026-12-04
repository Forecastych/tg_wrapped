import type { Call, ChatInfo, Msg, MsgKind, Person, PreparedChat, RawChat, RawFullExport, RawMessage, RawTextPart } from './types';

export class ExportError extends Error {}

const GROUP_TYPES = new Set(['private_group', 'private_supergroup', 'public_supergroup']);
const CHANNEL_TYPES = new Set(['private_channel', 'public_channel']);

/** Достаёт список чатов из любого экспорта: одного чата или «всех данных» аккаунта. */
export function extractChats(data: unknown): { chats: RawChat[]; selfId: string | null } {
  if (!data || typeof data !== 'object') throw new ExportError('Это не похоже на экспорт Telegram: внутри не JSON-объект.');
  const obj = data as RawChat & RawFullExport;
  if (Array.isArray(obj.messages)) return { chats: [obj], selfId: null };
  if (obj.chats && Array.isArray(obj.chats.list)) {
    const uid = obj.personal_information?.user_id;
    const chats = obj.chats.list.filter((c) => Array.isArray(c?.messages) && c.messages.length > 0);
    if (!chats.length) throw new ExportError('В экспорте нет ни одного чата с сообщениями.');
    return { chats, selfId: uid ? `user${uid}` : null };
  }
  throw new ExportError('Не нашли в файле сообщений. Нужен result.json из экспорта Telegram Desktop в формате JSON.');
}

export function chatTitle(c: RawChat): string {
  if (c.type === 'saved_messages') return 'Избранное';
  return c.name?.trim() || 'Без названия';
}

export function listChats(chats: RawChat[]): ChatInfo[] {
  return chats
    .map((c, index) => ({
      index,
      name: chatTitle(c),
      type: c.type,
      messages: c.messages.reduce((n, m) => n + (m.type === 'message' ? 1 : 0), 0),
    }))
    .filter((c) => c.messages > 0 && !CHANNEL_TYPES.has(c.type))
    .sort((a, b) => b.messages - a.messages);
}

export function flattenText(text: RawMessage['text']): string {
  if (!text) return '';
  if (typeof text === 'string') return text;
  let out = '';
  for (const p of text as RawTextPart[]) out += typeof p === 'string' ? p : (p?.text ?? '');
  return out;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/;

export function parseWallClock(s: string): { t: number; year: number; month: number; hour: number; dow: number; day: number } | null {
  const m = DATE_RE.exec(s);
  if (!m) return null;
  const year = +m[1],
    month = +m[2] - 1,
    d = +m[3],
    hour = +m[4];
  const dayMs = Date.UTC(year, month, d);
  const t = dayMs + hour * 3600_000 + +m[5] * 60_000 + +m[6] * 1000;
  const day = Math.floor(dayMs / 86_400_000);
  const dow = (new Date(dayMs).getUTCDay() + 6) % 7;
  return { t, year, month, hour, dow, day };
}

function kindOf(m: RawMessage): MsgKind {
  switch (m.media_type) {
    case 'voice_message':
      return 'voice';
    case 'video_message':
      return 'round';
    case 'sticker':
      return 'sticker';
    case 'animation':
      return 'gif';
    case 'video_file':
      return 'video';
    case 'audio_file':
      return 'audio';
  }
  if (m.photo) return 'photo';
  if ((m as { poll?: unknown }).poll) return 'poll';
  if (m.file) return 'file';
  return 'text';
}

export function prepareChat(c: RawChat): PreparedChat {
  const people: Person[] = [];
  const byId = new Map<string, number>();
  const personIdx = (id: string | undefined, name: string | null | undefined): number => {
    const key = id || `name:${name ?? ''}`;
    let i = byId.get(key);
    if (i === undefined) {
      i = people.length;
      byId.set(key, i);
      people.push({ id: key, name: name?.trim() || 'Удалённый аккаунт' });
    } else if (name && people[i].name === 'Удалённый аккаунт') {
      people[i].name = name.trim();
    }
    return i;
  };

  const messages: Msg[] = [];
  const calls: Call[] = [];
  const years = new Set<number>();

  for (const m of c.messages) {
    const when = parseWallClock(m.date);
    if (!when) continue;
    if (m.type === 'service') {
      if ((m.action === 'phone_call' || m.action === 'group_call') && m.duration_seconds) {
        calls.push({ t: when.t, year: when.year, author: personIdx(m.actor_id, m.actor), seconds: m.duration_seconds });
      }
      continue;
    }
    if (m.type !== 'message') continue;
    const kind = kindOf(m);
    years.add(when.year);
    messages.push({
      id: m.id,
      ...when,
      author: personIdx(m.from_id, m.from),
      text: flattenText(m.text),
      kind,
      duration: m.duration_seconds ?? 0,
      stickerEmoji: kind === 'sticker' ? (m.sticker_emoji ?? null) : null,
      forwarded: !!m.forwarded_from,
      reactions: (m.reactions ?? [])
        .filter((r) => r.type === 'emoji' && r.emoji)
        .map((r) => ({ emoji: r.emoji as string, count: r.count || 0 })),
    });
  }
  messages.sort((a, b) => a.t - b.t || a.id - b.id);

  return {
    name: chatTitle(c),
    type: c.type,
    isGroup: GROUP_TYPES.has(c.type) || people.length > 2,
    people,
    messages,
    calls,
    years: [...years].sort((a, b) => a - b),
  };
}
