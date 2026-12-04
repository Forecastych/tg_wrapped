// Формат экспорта Telegram Desktop («Экспорт истории чата» → JSON, файл result.json).
// Описаны только поля, которые мы читаем; остальное игнорируется.

export type RawTextPart = string | { type: string; text: string; href?: string };

export interface RawReaction {
  type: string; // 'emoji' | 'custom_emoji' | 'paid'
  count: number;
  emoji?: string;
}

export interface RawMessage {
  id: number;
  type: string; // 'message' | 'service'
  date: string; // '2025-03-04T21:15:02', локальное время компьютера, где делали экспорт
  date_unixtime?: string;
  from?: string | null;
  from_id?: string;
  actor?: string | null;
  actor_id?: string;
  action?: string;
  text?: string | RawTextPart[];
  media_type?: string; // voice_message | video_message | sticker | animation | video_file | audio_file
  mime_type?: string;
  duration_seconds?: number;
  sticker_emoji?: string;
  photo?: string;
  file?: string;
  reply_to_message_id?: number;
  forwarded_from?: string | null;
  reactions?: RawReaction[];
}

export interface RawChat {
  name?: string | null;
  type: string;
  id: number;
  messages: RawMessage[];
}

export interface RawFullExport {
  personal_information?: { user_id?: number; first_name?: string; last_name?: string };
  chats?: { list?: RawChat[] };
}

// ---------- После нормализации ----------

export type MsgKind =
  | 'text'
  | 'voice'
  | 'round'
  | 'sticker'
  | 'photo'
  | 'video'
  | 'gif'
  | 'audio'
  | 'file'
  | 'poll'
  | 'other';

export interface Msg {
  id: number;
  /** Миллисекунды «настенного» времени из экспорта, посчитанные как UTC. Годится для разниц и календаря. */
  t: number;
  year: number;
  month: number; // 0..11
  hour: number; // 0..23
  dow: number; // 0 = понедельник
  day: number; // номер дня с эпохи
  author: number; // индекс в people
  text: string;
  kind: MsgKind;
  duration: number; // секунды для голосовых, кружков, видео
  stickerEmoji: string | null;
  forwarded: boolean;
  reactions: { emoji: string; count: number }[];
}

export interface Call {
  t: number;
  year: number;
  author: number;
  seconds: number;
}

export interface Person {
  id: string;
  name: string;
}

export interface PreparedChat {
  name: string;
  type: string;
  isGroup: boolean;
  people: Person[];
  messages: Msg[];
  calls: Call[];
  years: number[];
}

export interface ChatInfo {
  index: number;
  name: string;
  type: string;
  messages: number;
}

// ---------- Результат ----------

export type Period = number | 'all';

export interface PersonStats {
  idx: number;
  name: string;
  messages: number;
  words: number;
  avgWords: number;
  voiceCount: number;
  voiceSeconds: number;
  roundCount: number;
  stickers: number;
  photos: number;
  videos: number;
  gifs: number;
  forwarded: number;
  starts: number;
  lastWord: number;
  medianReplySec: number | null;
  /** Сколько обычно ждут первого ответа этого человека, когда разговор начал кто-то другой. */
  medianFirstReplySec: number | null;
  replies: number;
  laughs: number;
  laughsCaused: number;
  night: number;
  reactionsReceived: number;
  love: number;
  thanks: number;
  sorry: number;
  topWords: [string, number][];
  topEmoji: [string, number][];
  signatureWord: string | null;
}

export type NominationKind = 'flood' | 'voice' | 'night' | 'sticker' | 'writer' | 'funny' | 'starter' | 'star';

export interface Nomination {
  key: NominationKind;
  person: number; // индекс в people (= PersonStats.idx)
  value: number;
}

export interface Stats {
  chatName: string;
  chatType: string;
  isGroup: boolean;
  period: Period;
  years: number[];
  people: PersonStats[]; // по убыванию сообщений
  totals: {
    messages: number;
    words: number;
    voiceSeconds: number;
    voiceCount: number;
    roundCount: number;
    stickers: number;
    photos: number;
    videos: number;
    gifs: number;
    activeDays: number;
    spanDays: number;
    calls: number;
    callSeconds: number;
    conversations: number;
  };
  heatmap: number[][]; // [7][24]
  timeline: { label: string; count: number }[]; // по месяцам за год или по годам за всё время
  peakHour: number;
  nightShare: number;
  busiestDay: { day: number; count: number; topWord: string | null } | null;
  longestStreak: { days: number; from: number; to: number } | null;
  longestSilence: { hours: number; from: number; to: number } | null;
  firstMessage: { t: number; author: number; text: string } | null;
  lastMessage: { t: number; author: number; text: string } | null;
  longestMessage: { t: number; author: number; words: number; preview: string } | null;
  topWords: [string, number][];
  topEmoji: [string, number][];
  topStickers: [string, number][];
  topReactions: [string, number][];
  nominations: Nomination[];
}
