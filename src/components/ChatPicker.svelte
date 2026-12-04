<script lang="ts">
  import type { ChatInfo } from '../lib/types';
  import type { Snippet } from 'svelte';
  import { createFormat } from '../lib/format';
  import { chatName, textFor, type Locale } from '../lib/i18n';

  let { locale, languageSwitch, list, onOpen, onBack, busy = false }: {
    locale: Locale;
    languageSwitch: Snippet;
    list: ChatInfo[];
    onOpen: (i: number) => void;
    onBack: () => void;
    busy?: boolean;
  } = $props();

  let q = $state('');
  const t = $derived(textFor(locale));
  const fmt = $derived(createFormat(locale));
  const types = $derived<Record<string, string>>({
    personal_chat: t('личный', 'personal chat'),
    private_group: t('группа', 'group'),
    private_supergroup: t('группа', 'group'),
    public_supergroup: t('публичная группа', 'public group'),
    saved_messages: t('избранное', 'saved messages'),
    bot_chat: t('бот', 'bot'),
  });
  const shown = $derived(list
    .map((chat) => ({ ...chat, name: chatName(locale, chat.name, chat.type) }))
    .filter((chat) => chat.name.toLowerCase().includes(q.trim().toLowerCase()))
    .slice(0, 200));
  const searchLabel = $derived(t('Найти чат по названию', 'Search by chat name'));
</script>

<main>
  <header>
    <button class="back" onclick={onBack}>← {t('Другой файл', 'Choose another file')}</button>
    {@render languageSwitch()}
  </header>
  <h1>{t('Какой чат смотрим?', 'Choose a chat')}</h1>
  <p class="sub">{t(`В экспорте ${fmt.count(list.length, 'chat')}. Сверху самые болтливые.`, `${fmt.count(list.length, 'chat')} in your export, sorted by message count.`)}</p>

  <input class="search" type="search" placeholder={searchLabel} bind:value={q} aria-label={searchLabel} />

  <ul aria-busy={busy}>
    {#each shown as c (c.index)}
      <li>
        <button onclick={() => onOpen(c.index)} disabled={busy}>
          <span class="name">{c.name}</span>
          <span class="meta">{types[c.type] ?? t('чат', 'chat')}, {fmt.count(c.messages, 'message')}</span>
        </button>
      </li>
    {:else}
      <li class="empty">{t('Чатов с таким названием нет.', 'No chats with that name.')}</li>
    {/each}
  </ul>
</main>

<style>
  main {
    max-width: 640px;
    margin: 0 auto;
    padding: 20px 16px 48px;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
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
