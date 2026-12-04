/// <reference lib="webworker" />
// Весь тяжёлый разбор живёт тут: огромный result.json не держит основной поток и не попадает в память страницы.
import { extractChats, listChats, prepareChat, ExportError } from './parse';
import { computeStats, defaultPeriod } from './stats';
import { demoGroup, demoPersonal } from './demo';
import type { Locale, MessageKey } from './i18n';
import type { ChatInfo, PreparedChat, RawChat, Period, Stats } from './types';

export type DemoKind = 'personal' | 'group';

export type WorkerRequest =
  | { type: 'file'; file: File }
  | { type: 'demo'; which: DemoKind; locale: Locale; period?: Period }
  | { type: 'open'; index: number }
  | { type: 'period'; period: Period };

type WorkerResult =
  | { type: 'progress' | 'error'; key: MessageKey }
  | { type: 'chats'; list: ChatInfo[] }
  | { type: 'stats'; stats: Stats };

type WorkerIn = WorkerRequest & { requestId: number };
export type WorkerOut = WorkerResult & { requestId: number };

let chats: RawChat[] = [];
let prepared: PreparedChat | null = null;

function open(index: number, period?: Period) {
  const chat = prepareChat(chats[index]);
  if (!chat.messages.length) throw new ExportError('noDatedMessages');
  prepared = chat;
  const p = period ?? defaultPeriod(chat.years);
  return computeStats(chat, p);
}

self.onmessage = async (e: MessageEvent<WorkerIn>) => {
  const msg = e.data;
  const post = (result: WorkerResult) => self.postMessage({ ...result, requestId: msg.requestId } satisfies WorkerOut);
  try {
    if (msg.type === 'file') {
      post({ type: 'progress', key: 'reading' });
      const text = await msg.file.text();
      post({ type: 'progress', key: 'parsing' });
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        throw new ExportError('invalidJson');
      }
      chats = extractChats(data).chats;
      const list = listChats(chats);
      if (!list.length) throw new ExportError('noSupportedChats');
      if (list.length === 1) post({ type: 'stats', stats: open(list[0].index) });
      else post({ type: 'chats', list });
    } else if (msg.type === 'demo') {
      chats = [msg.which === 'group' ? demoGroup(msg.locale) : demoPersonal(msg.locale)];
      post({ type: 'stats', stats: open(0, msg.period) });
    } else if (msg.type === 'open') {
      post({ type: 'progress', key: 'counting' });
      post({ type: 'stats', stats: open(msg.index) });
    } else if (msg.type === 'period' && prepared) {
      post({ type: 'stats', stats: computeStats(prepared, msg.period) });
    }
  } catch (err) {
    post({ type: 'error', key: err instanceof ExportError ? err.key : 'parseFailed' });
  }
};
