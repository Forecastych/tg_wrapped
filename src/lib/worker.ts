/// <reference lib="webworker" />
// Весь тяжёлый разбор живёт тут: огромный result.json не держит основной поток и не попадает в память страницы.
import { extractChats, listChats, prepareChat, ExportError } from './parse';
import { computeStats, defaultPeriod } from './stats';
import { demoGroup, demoPersonal } from './demo';
import type { PreparedChat, RawChat, Period } from './types';

export type WorkerIn =
  | { type: 'file'; file: File }
  | { type: 'demo'; which: 'personal' | 'group' }
  | { type: 'open'; index: number }
  | { type: 'period'; period: Period };

let chats: RawChat[] = [];
let prepared: PreparedChat | null = null;

const post = (m: unknown) => (self as unknown as Worker).postMessage(m);

function open(index: number, period?: Period) {
  prepared = prepareChat(chats[index]);
  const p = period ?? defaultPeriod(prepared.years);
  post({ type: 'stats', stats: computeStats(prepared, p) });
}

self.onmessage = async (e: MessageEvent<WorkerIn>) => {
  const msg = e.data;
  try {
    if (msg.type === 'file') {
      post({ type: 'progress', text: 'Читаем файл…' });
      const text = await msg.file.text();
      post({ type: 'progress', text: 'Разбираем переписку…' });
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        throw new ExportError('Файл не читается как JSON. В Telegram Desktop при экспорте выберите формат «Машиночитаемый JSON».');
      }
      chats = extractChats(data).chats;
      const list = listChats(chats);
      if (!list.length) throw new ExportError('В файле нет личных чатов или групп с сообщениями. Каналы мы не считаем.');
      if (list.length === 1) open(list[0].index);
      else post({ type: 'chats', list });
    } else if (msg.type === 'demo') {
      chats = [msg.which === 'group' ? demoGroup() : demoPersonal()];
      open(0);
    } else if (msg.type === 'open') {
      post({ type: 'progress', text: 'Считаем…' });
      open(msg.index);
    } else if (msg.type === 'period' && prepared) {
      post({ type: 'stats', stats: computeStats(prepared, msg.period) });
    }
  } catch (err) {
    const text = err instanceof ExportError ? err.message : `Не получилось разобрать файл: ${(err as Error)?.message ?? err}`;
    post({ type: 'error', text });
  }
};
