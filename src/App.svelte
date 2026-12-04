<script lang="ts">
  import Landing from './components/Landing.svelte';
  import ChatPicker from './components/ChatPicker.svelte';
  import LanguageSwitch from './components/LanguageSwitch.svelte';
  import Story from './components/Story.svelte';
  import { initialLocale, message, storeLocale, textFor, type Locale, type MessageKey } from './lib/i18n';
  import type { ChatInfo, Period, Stats } from './lib/types';
  import type { DemoKind, WorkerOut, WorkerRequest } from './lib/worker';
  import ChatWorker from './lib/worker.ts?worker';

  type View =
    | { name: 'landing' }
    | { name: 'busy'; key: MessageKey }
    | { name: 'pick'; list: ChatInfo[] }
    | { name: 'story'; stats: Stats }
    | { name: 'error'; key: MessageKey };

  let locale = $state(initialLocale());
  const t = $derived(textFor(locale));
  let view = $state<View>({ name: 'landing' });
  let list = $state<ChatInfo[] | null>(null);
  let periodBusy = $state(false);
  let pickBusy = $state(false);
  let demo: DemoKind | null = null;
  let pendingPeriod: Period | undefined;

  $effect(() => {
    document.documentElement.lang = locale;
    document.title = t('Итоги чата', 'Telegram Chat Wrapped');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t(
      'Итоги переписки в Telegram: кто пишет больше, кто первым начинает и кто кого смешит. Всё считается в браузере.',
      'Get a Telegram chat recap with shareable cards. Everything runs in your browser and your export stays on your device.',
    ));
  });

  function changeLocale(next: Locale) {
    if (locale === next) return;
    locale = next;
    storeLocale(next);
    if (demo && (view.name === 'story' || view.name === 'busy')) {
      const period = pendingPeriod ?? (view.name === 'story' ? view.stats.period : undefined);
      send({ type: 'demo', which: demo, locale, period });
    }
  }

  let worker: Worker | null = null;
  let requestId = 0;
  function send(msg: WorkerRequest) {
    if (!worker) {
      worker = new ChatWorker();
      worker.onmessage = (e: MessageEvent<WorkerOut>) => {
        const d = e.data;
        if (d.requestId !== requestId) return;
        if (d.type === 'progress') {
          if (view.name === 'pick') pickBusy = true;
          else view = { name: 'busy', key: d.key };
          return;
        }
        periodBusy = false;
        pickBusy = false;
        pendingPeriod = undefined;
        if (d.type === 'chats') {
          list = d.list;
          view = { name: 'pick', list: d.list };
        } else if (d.type === 'stats') {
          view = { name: 'story', stats: d.stats };
        } else if (d.type === 'error') {
          view = { name: 'error', key: d.key };
        }
      };
      worker.onerror = () => {
        worker?.terminate();
        worker = null;
        pendingPeriod = undefined;
        periodBusy = false;
        pickBusy = false;
        view = { name: 'error', key: 'workerFailed' };
      };
    }
    worker.postMessage({ ...msg, requestId: ++requestId });
  }

  function onFile(file: File) {
    demo = null;
    list = null;
    view = { name: 'busy', key: 'reading' };
    send({ type: 'file', file });
  }

  function onDemo(which: DemoKind) {
    demo = which;
    list = null;
    view = { name: 'busy', key: 'demo' };
    send({ type: 'demo', which, locale });
  }

  function onPeriod(period: Period) {
    pendingPeriod = period;
    periodBusy = true;
    send({ type: 'period', period });
  }

  function back() {
    requestId++;
    pendingPeriod = undefined;
    periodBusy = false;
    pickBusy = false;
    demo = null;
    if (list && view.name === 'story') view = { name: 'pick', list };
    else view = { name: 'landing' };
  }
</script>

{#snippet languageSwitch()}
  <LanguageSwitch {locale} onChange={changeLocale} />
{/snippet}

{#if view.name === 'landing' || view.name === 'error' || view.name === 'busy'}
  <Landing
    {locale}
    {languageSwitch}
    {onFile}
    {onDemo}
    error={view.name === 'error' ? message(locale, view.key) : null}
    busy={view.name === 'busy' ? message(locale, view.key) : null}
  />
{:else if view.name === 'pick'}
  <ChatPicker
    {locale}
    {languageSwitch}
    busy={pickBusy}
    list={view.list}
    onOpen={(index) => {
      pickBusy = true;
      send({ type: 'open', index });
    }}
    onBack={back}
  />
{:else if view.name === 'story'}
  {#key view.stats.chatName + view.stats.period}
    <Story
      {locale}
      {languageSwitch}
      stats={view.stats}
      {onPeriod}
      {periodBusy}
      onBack={back}
      backLabel={list ? t('Другой чат', 'Choose another chat') : t('Другой файл', 'Choose another file')}
    />
  {/key}
{/if}
