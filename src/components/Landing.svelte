<script lang="ts">
  import type { Snippet } from 'svelte';
  import { textFor, type Locale } from '../lib/i18n';

  let {
    locale,
    languageSwitch,
    onFile,
    onDemo,
    error = null,
    busy = null,
  }: {
    locale: Locale;
    languageSwitch: Snippet;
    onFile: (f: File) => void;
    onDemo: (which: 'personal' | 'group') => void;
    error?: string | null;
    busy?: string | null;
  } = $props();

  const t = $derived(textFor(locale));
  let over = $state(false);
  let input: HTMLInputElement;

  function take(files: FileList | null | undefined) {
    const f = files?.[0];
    if (f && !busy) onFile(f);
    if (input) input.value = '';
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    over = false;
    take(e.dataTransfer?.files);
  }
</script>

<svelte:window
  ondragover={(e) => {
    e.preventDefault();
    over = true;
  }}
  ondragleave={(e) => {
    if (!e.relatedTarget) over = false;
  }}
  ondrop={drop}
/>

<main class:over>
  <header>
    <span class="mark">{t('итоги чата', 'chat wrapped')}</span>
    <div class="header-links">
      {@render languageSwitch()}
      <a href="https://github.com/Forecastych/tg_wrapped" target="_blank" rel="noreferrer">{t('Исходный код', 'Source code')}</a>
    </div>
  </header>

  <section class="hero">
    <div class="lead">
      <h1 class:english={locale === 'en'}>{t('Ваш чат', 'Your chat')}<br />{t('за год', 'Wrapped')}</h1>
      <p class="sub">{t(
        'Кто пишет больше, кто первым начинает разговор, кто кого смешит и сколько часов ушло на голосовые. Для личных чатов и групп в Telegram.',
        'Who texts first? Who makes everyone laugh? How many hours went into voice notes? Find out with a recap of your Telegram chat or group.',
      )}</p>

      <div class="composer" class:busy={!!busy}>
        <button class="attach" onclick={() => input.click()} disabled={!!busy}>
          {#if busy}
            <span class="spinner" aria-hidden="true"></span>
            {busy}
          {:else}
            {t('Выбрать result.json', 'Choose result.json')}
          {/if}
        </button>
        <span class="hint">{t('или перетащите файл в окно', 'or drop a file here')}</span>
        <input bind:this={input} type="file" accept=".json,application/json" hidden onchange={(e) => take(e.currentTarget.files)} />
      </div>

      {#if error}
        <p class="error" role="alert">{error}</p>
      {/if}

      <div class="demo">
        <span>{t('Нет файла под рукой?', 'No export handy?')}</span>
        <button onclick={() => onDemo('personal')} disabled={!!busy}>{t('Пример: личный чат', 'Try a personal chat')}</button>
        <button onclick={() => onDemo('group')} disabled={!!busy}>{t('Пример: группа', 'Try a group chat')}</button>
      </div>
    </div>

    <div class="preview" aria-hidden="true">
      <div class="bubble in">{t('10 604 сообщения за год', '10,604 messages this year')}</div>
      <div class="bubble in">{t('первой обычно пишет Лиза', 'Lisa usually texts first')}</div>
      <div class="bubble out">{t('а я отвечаю за две минуты', 'and I reply in two minutes')}</div>
      <div class="bubble in">{t('больше всего вы болтали 14 марта', 'you chatted most on March 14')}</div>
      <div class="bubble out">{t('и 45 дней подряд без перерыва', 'and kept it up for 45 days straight')}</div>
      <div class="bubble in big">😂 × 954</div>
    </div>
  </section>

  <section class="how">
    <h2>{t('Как достать файл', 'How to export your chat')}</h2>
    <ol>
      <li>{t('Откройте нужный чат в', 'Open the chat in')} <b>Telegram Desktop</b>{t(' на компьютере. В телефоне экспорта нет.', ' on your computer. The mobile app has no export option.')}</li>
      <li>{t('Нажмите', 'Click')} <b>⋮</b> {t('справа вверху и выберите', 'in the top-right corner and choose')} <b>{t('Экспорт истории чата', 'Export chat history')}</b>.</li>
      <li>{t('Снимите все галочки с фото, видео и файлов: они не нужны, а экспорт без них в разы быстрее.', 'Uncheck photos, videos, and other files to speed up the export.')}</li>
      <li>{t('Внизу выберите формат', 'Choose')} <b>{t('Машиночитаемый JSON', 'Machine-readable JSON')}</b> {t('и нажмите «Экспортировать».', 'as the format and click Export.')}</li>
      <li>{t('Выберите файл', 'Choose')} <b>result.json</b> {t('из папки экспорта.', 'from the export folder.')}</li>
    </ol>
    <p class="also">{t(
      'Подойдёт и полный экспорт аккаунта: «Настройки → Продвинутые настройки → Экспорт данных из Telegram», тоже в JSON. Тогда мы покажем список чатов, а вы выберете нужный.',
      'A full account export works too. Go to Settings → Advanced → Export Telegram data and choose JSON. You can pick a chat from the list after opening the file.',
    )}</p>
  </section>

  <section class="privacy">
    <h2>{t('Переписка остаётся у вас', 'Your chat stays on your device')}</h2>
    <p>{t(
      'Файл не отправляется никуда: всё считается прямо в этой вкладке. Код открыт, его можно прочитать или запустить у себя.',
      'Your export is processed right here in your browser. You can read the source code or run the app yourself.',
    )}</p>
  </section>

  <footer>{t('Неофициальный проект, не связан с Telegram.', 'An unofficial project with no affiliation to Telegram.')}</footer>
</main>

<style>
  main {
    max-width: 1120px;
    margin: 0 auto;
    padding: 20px 16px 48px;
    transition: background-color 0.2s;
  }

  main.over {
    background: color-mix(in srgb, var(--violet-deep) 60%, transparent);
    border-radius: 24px;
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    font-size: 15px;
  }

  .header-links {
    display: flex;
    align-items: center;
    gap: 12px;
    white-space: nowrap;
  }

  .mark {
    font-family: var(--display);
    font-size: 18px;
    color: var(--lemon);
  }

  header a {
    opacity: 0.85;
  }

  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    gap: 48px;
    align-items: center;
    padding: 56px 0 72px;
  }

  h1 {
    font-family: var(--display);
    font-weight: 400;
    font-size: clamp(64px, 11vw, 132px);
    line-height: 0.92;
    letter-spacing: -0.02em;
    margin: 0 0 36px;
    color: var(--milk);
  }

  h1.english {
    font-size: clamp(42px, 9.5vw, 110px);
  }

  .sub {
    font-size: 19px;
    max-width: 34em;
    margin: 0 0 32px;
    opacity: 0.92;
  }

  .composer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 18px;
  }

  .attach {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    border: 0;
    background: var(--lemon);
    color: var(--ink);
    font-weight: 700;
    font-size: 18px;
    padding: 16px 26px;
    border-radius: 999px 999px 999px 8px;
    box-shadow: 0 6px 0 var(--ink);
    transition: transform 0.08s, box-shadow 0.08s;
  }

  .attach:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 0 var(--ink);
  }

  .attach:active:not(:disabled) {
    transform: translateY(4px);
    box-shadow: 0 2px 0 var(--ink);
  }

  .attach:disabled {
    cursor: progress;
  }

  .hint {
    opacity: 0.8;
  }

  .spinner {
    width: 18px;
    height: 18px;
    border: 3px solid var(--ink);
    border-right-color: transparent;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .error {
    margin: 20px 0 0;
    background: var(--milk);
    color: var(--ink);
    padding: 12px 16px;
    border-radius: 16px 16px 16px 4px;
    max-width: 34em;
    border-left: 6px solid var(--pink);
  }

  .demo {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-top: 36px;
    font-size: 15px;
  }

  .demo span {
    opacity: 0.8;
    margin-right: 4px;
  }

  .demo button {
    background: transparent;
    border: 2px solid color-mix(in srgb, var(--milk) 55%, transparent);
    border-radius: 999px;
    padding: 8px 16px;
  }

  .demo button:hover:not(:disabled) {
    border-color: var(--milk);
    background: color-mix(in srgb, var(--milk) 10%, transparent);
  }

  .preview {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 28px 22px;
    background: var(--ink);
    border-radius: 36px;
    transform: rotate(2.5deg);
    box-shadow: 14px 14px 0 var(--pink);
  }

  .bubble {
    max-width: 82%;
    padding: 10px 15px;
    font-size: 17px;
    line-height: 1.3;
    border-radius: 18px;
    animation: pop 0.45s cubic-bezier(0.2, 1.4, 0.4, 1) backwards;
  }

  .bubble.in {
    align-self: flex-start;
    background: var(--milk);
    color: var(--ink);
    border-bottom-left-radius: 4px;
  }

  .bubble.out {
    align-self: flex-end;
    background: var(--mint);
    color: var(--ink);
    border-bottom-right-radius: 4px;
  }

  .bubble.big {
    font-family: var(--display);
    font-size: 34px;
    background: var(--lemon);
  }

  .bubble:nth-child(1) { animation-delay: 0.1s; }
  .bubble:nth-child(2) { animation-delay: 0.45s; }
  .bubble:nth-child(3) { animation-delay: 0.8s; }
  .bubble:nth-child(4) { animation-delay: 1.15s; }
  .bubble:nth-child(5) { animation-delay: 1.5s; }
  .bubble:nth-child(6) { animation-delay: 1.85s; }

  @keyframes pop {
    from {
      opacity: 0;
      transform: translateY(10px) scale(0.92);
    }
  }

  h2 {
    font-family: var(--display);
    font-weight: 400;
    font-size: clamp(30px, 4.5vw, 44px);
    line-height: 1.05;
    margin: 0 0 20px;
    text-wrap: balance;
  }

  .how,
  .privacy {
    max-width: 44em;
    padding: 36px 0;
  }

  .how {
    border-top: 2px solid color-mix(in srgb, var(--milk) 25%, transparent);
  }

  ol {
    margin: 0;
    padding-left: 1.4em;
    font-size: 18px;
  }

  li {
    padding: 6px 0 6px 6px;
  }

  li::marker {
    font-family: var(--display);
    color: var(--lemon);
  }

  .also,
  .privacy p {
    font-size: 17px;
    opacity: 0.9;
  }

  .privacy {
    background: var(--lemon);
    color: var(--ink);
    padding: 32px 32px 28px;
    border-radius: 32px 32px 32px 8px;
    margin-top: 16px;
  }

  .privacy p {
    margin: 0;
    opacity: 1;
  }

  footer {
    margin-top: 40px;
    font-size: 14px;
    opacity: 0.7;
  }

  @media (max-width: 820px) {
    .hero {
      grid-template-columns: 1fr;
      gap: 40px;
      padding: 36px 0 48px;
    }
    .preview {
      transform: rotate(1.5deg);
      box-shadow: 8px 8px 0 var(--pink);
      margin-right: 8px;
    }
    .sub {
      font-size: 17px;
    }
    .privacy {
      padding: 24px 20px 22px;
    }
  }
</style>
