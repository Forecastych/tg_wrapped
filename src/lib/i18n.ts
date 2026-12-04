export type Locale = 'ru' | 'en';

export function textFor(locale: Locale) {
  return <T>(ru: T, en: T): T => (locale === 'ru' ? ru : en);
}

function supportedLocale(value: string | null): Locale | undefined {
  return value === 'ru' || value === 'en' ? value : undefined;
}

const STORAGE_KEY = 'tg_wrapped.locale';

export function initialLocale(): Locale {
  const requested = supportedLocale(new URLSearchParams(location.search).get('lang'));
  if (requested) return requested;
  try {
    const saved = supportedLocale(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // The app also works with browser storage disabled.
  }
  for (const language of navigator.languages) {
    const supported = supportedLocale(language.toLowerCase().split('-')[0]);
    if (supported) return supported;
  }
  return 'en';
}

export function storeLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // The in-memory choice still applies.
  }
  const url = new URL(location.href);
  if (!url.searchParams.has('lang')) return;
  url.searchParams.set('lang', locale);
  history.replaceState(history.state, '', url);
}

export function chatName(locale: Locale, name: string, type: string) {
  const t = textFor(locale);
  if (type === 'saved_messages') return t('Избранное', 'Saved Messages');
  return name || t('Без названия', 'Untitled chat');
}

const workerText = {
  reading: ['Читаем файл…', 'Reading the file…'],
  parsing: ['Разбираем переписку…', 'Reading your chat history…'],
  counting: ['Считаем…', 'Calculating…'],
  demo: ['Собираем пример…', 'Preparing the demo…'],
  notAnObject: ['Это не похоже на экспорт Telegram: внутри не JSON-объект.', "This doesn't look like a Telegram export. The file must contain a JSON object."],
  noChats: ['В экспорте нет ни одного чата с сообщениями.', 'The export contains no chats with messages.'],
  missingMessages: ['Не нашли в файле сообщений. Нужен result.json из экспорта Telegram Desktop в формате JSON.', 'No messages found. Choose the result.json file from a Telegram Desktop export.'],
  invalidJson: ['Файл не читается как JSON. В Telegram Desktop при экспорте выберите формат «Машиночитаемый JSON».', 'Could not read the file as JSON. Choose “Machine-readable JSON” when exporting from Telegram Desktop.'],
  noSupportedChats: ['В файле нет личных чатов или групп с сообщениями. Каналы мы не считаем.', 'No personal chats or groups with messages found. Channels are excluded.'],
  noDatedMessages: ['В чате нет сообщений с корректной датой.', 'This chat has no messages with a valid date.'],
  parseFailed: ['Не получилось разобрать файл.', 'Could not read the export.'],
  workerFailed: ['Файл не удалось обработать в этой вкладке. Попробуйте экспортировать один чат без медиа.', 'This tab could not process the file. Try exporting one chat without media.'],
} satisfies Record<string, [string, string]>;

export type MessageKey = keyof typeof workerText;

export function message(locale: Locale, key: MessageKey) {
  return workerText[key][locale === 'ru' ? 0 : 1];
}
