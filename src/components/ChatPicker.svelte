<script lang="ts">
  import type { ChatInfo } from '../lib/types';
  import { count } from '../lib/format';

  let { list, onOpen, onBack, busy = false }: { list: ChatInfo[]; onOpen: (i: number) => void; onBack: () => void; busy?: boolean } = $props();

  let q = $state('');
  const TYPE: Record<string, string> = {
    personal_chat: 'личный',
    private_group: 'группа',
    private_supergroup: 'группа',
    public_supergroup: 'публичная группа',
    saved_messages: 'избранное',
    bot_chat: 'бот',
  };
  const shown = $derived(list.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 200));
</script>

<main>
  <button class="back" onclick={onBack}>← Другой файл</button>
  <h1>Какой чат смотрим?</h1>
  <p class="sub">В экспорте {count(list.length, 'чат', 'чата', 'чатов')}. Сверху самые болтливые.</p>

  <input class="search" type="search" placeholder="Найти по названию" bind:value={q} aria-label="Найти чат по названию" />

  <ul aria-busy={busy}>
    {#each shown as c (c.index)}
      <li>
        <button onclick={() => onOpen(c.index)} disabled={busy}>
          <span class="name">{c.name}</span>
          <span class="meta">{TYPE[c.type] ?? 'чат'}, {count(c.messages, 'сообщение', 'сообщения', 'сообщений')}</span>
        </button>
      </li>
    {:else}
      <li class="empty">Чатов с таким названием нет.</li>
    {/each}
  </ul>
</main>

<style>
  main {
    max-width: 640px;
    margin: 0 auto;
    padding: 20px 16px 48px;
  }
  .back {
    background: none;
    border: 0;
    padding: 6px 0;
    opacity: 0.85;
  }
  h1 {
    font-family: var(--display);
    font-weight: 400;
    font-size: clamp(36px, 7vw, 56px);
    line-height: 1;
    margin: 28px 0 10px;
  }
  .sub {
    margin: 0 0 20px;
    opacity: 0.85;
  }
  .search {
    width: 100%;
    padding: 14px 18px;
    border-radius: 999px;
    border: 0;
    background: var(--milk);
    color: var(--ink);
    font-size: 17px;
    margin-bottom: 16px;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  ul[aria-busy='true'] {
    opacity: 0.6;
    cursor: progress;
  }
  li button {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    text-align: left;
    background: var(--violet-deep);
    border: 0;
    border-radius: 18px 18px 18px 6px;
    padding: 14px 18px;
  }
  li button:hover:not(:disabled) {
    background: var(--ink);
  }
  .name {
    font-weight: 600;
    font-size: 17px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .meta {
    flex: none;
    font-size: 14px;
    opacity: 0.75;
  }
  .empty {
    opacity: 0.8;
    padding: 12px 4px;
  }
</style>
