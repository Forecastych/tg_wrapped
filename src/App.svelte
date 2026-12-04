<script lang="ts">
  import Landing from './components/Landing.svelte';
  import ChatPicker from './components/ChatPicker.svelte';
  import Story from './components/Story.svelte';
  import type { ChatInfo, Period, Stats } from './lib/types';
  import type { WorkerIn } from './lib/worker';
  import ChatWorker from './lib/worker.ts?worker';

  type View =
    | { name: 'landing' }
    | { name: 'busy'; text: string }
    | { name: 'pick'; list: ChatInfo[] }
    | { name: 'story'; stats: Stats }
    | { name: 'error'; text: string };

  let view = $state<View>({ name: 'landing' });
  let list = $state<ChatInfo[] | null>(null);
  let periodBusy = $state(false);
  let pickBusy = $state(false);

  let worker: Worker | null = null;
  function send(msg: WorkerIn) {
    if (!worker) {
      worker = new ChatWorker();
      worker.onmessage = (e) => {
        const d = e.data;
        periodBusy = false;
        if (d.type !== 'progress') pickBusy = false;
        if (d.type === 'progress') {
          if (view.name === 'pick') pickBusy = true;
          else view = { name: 'busy', text: d.text };
        }
        else if (d.type === 'chats') {
          list = d.list;
          view = { name: 'pick', list: d.list };
        } else if (d.type === 'stats') view = { name: 'story', stats: d.stats };
        else if (d.type === 'error') view = { name: 'error', text: d.text };
      };
      worker.onerror = () => {
        view = { name: 'error', text: 'Файл оказался слишком большим для этой вкладки. Экспортируйте один чат без медиа и попробуйте снова.' };
      };
    }
    worker.postMessage(msg);
  }

  function onFile(file: File) {
    list = null;
    view = { name: 'busy', text: 'Читаем файл…' };
    send({ type: 'file', file });
  }

  function onDemo(which: 'personal' | 'group') {
    list = null;
    view = { name: 'busy', text: 'Собираем пример…' };
    send({ type: 'demo', which });
  }

  function onPeriod(period: Period) {
    periodBusy = true;
    send({ type: 'period', period });
  }

  function back() {
    if (list && view.name === 'story') view = { name: 'pick', list };
    else view = { name: 'landing' };
  }
</script>

{#if view.name === 'landing' || view.name === 'error' || view.name === 'busy'}
  <Landing
    {onFile}
    {onDemo}
    error={view.name === 'error' ? view.text : null}
    busy={view.name === 'busy' ? view.text : null}
  />
{:else if view.name === 'pick'}
  <ChatPicker busy={pickBusy} list={view.list} onOpen={(i) => send({ type: 'open', index: i })} onBack={() => (view = { name: 'landing' })} />
{:else if view.name === 'story'}
  {#key view.stats.chatName + view.stats.period}
    <Story stats={view.stats} {onPeriod} {periodBusy} onBack={back} backLabel={list ? 'Другой чат' : 'Другой файл'} />
  {/key}
{/if}
