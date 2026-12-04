<script lang="ts">
  let {
    onFile,
    onDemo,
    error = null,
    busy = null,
  }: {
    onFile: (f: File) => void;
    onDemo: (which: 'personal' | 'group') => void;
    error?: string | null;
    busy?: string | null;
  } = $props();

  let over = $state(false);
  let input: HTMLInputElement;

  function take(files: FileList | null | undefined) {
    const f = files?.[0];
    if (f) onFile(f);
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
    <span class="mark">итоги чата</span>
    <a href="https://github.com/Forecastych/tg_wrapped" target="_blank" rel="noreferrer">Исходный код</a>
  </header>

  <section class="hero">
    <div class="lead">
      <h1>Ваш чат<br />за год</h1>
      <p class="sub">
        Кто пишет больше, кто первым начинает разговор, кто кого смешит и сколько часов ушло на голосовые. Для личных
        чатов и групп в Telegram.
      </p>

      <div class="composer" class:busy={!!busy}>
        <button class="attach" onclick={() => input.click()} disabled={!!busy}>
          {#if busy}
            <span class="spinner" aria-hidden="true"></span>
            {busy}
          {:else}
            Выбрать result.json
          {/if}
        </button>
        <span class="hint">или перетащите файл в окно</span>
        <input bind:this={input} type="file" accept=".json,application/json" hidden onchange={(e) => take(e.currentTarget.files)} />
      </div>

      {#if error}
        <p class="error" role="alert">{error}</p>
      {/if}

      <div class="demo">
        <span>Нет файла под рукой?</span>
        <button onclick={() => onDemo('personal')} disabled={!!busy}>Пример: личный чат</button>
        <button onclick={() => onDemo('group')} disabled={!!busy}>Пример: группа</button>
      </div>
    </div>

    <div class="preview" aria-hidden="true">
      <div class="bubble in">10 604 сообщения за год</div>
      <div class="bubble in">первой обычно пишет Лиза</div>
      <div class="bubble out">а я отвечаю за две минуты</div>
      <div class="bubble in">больше всего вы болтали 14 марта</div>
      <div class="bubble out">и 45 дней подряд без перерыва</div>
      <div class="bubble in big">😂 × 954</div>
    </div>
  </section>

  <section class="how">
    <h2>Как достать файл</h2>
    <ol>
      <li>Откройте нужный чат в <b>Telegram Desktop</b> на компьютере. В телефоне экспорта нет.</li>
      <li>Нажмите <b>⋮</b> справа вверху и выберите <b>Экспорт истории чата</b>.</li>
      <li>Снимите все галочки с фото, видео и файлов: они не нужны, а экспорт без них в разы быстрее.</li>
      <li>Внизу выберите формат <b>Машиночитаемый JSON</b> и нажмите «Экспортировать».</li>
      <li>В папке экспорта лежит <b>result.json</b>. Его и загрузите сюда.</li>
    </ol>
    <p class="also">
      Подойдёт и полный экспорт аккаунта: «Настройки → Продвинутые настройки → Экспорт данных из Telegram», тоже в JSON.
      Тогда мы покажем список чатов, а вы выберете нужный.
    </p>
  </section>

  <section class="privacy">
    <h2>Переписка остаётся у вас</h2>
    <p>
      Файл не отправляется никуда: всё считается прямо в этой вкладке, сервера у сайта нет. Проверить просто: откройте
      страницу, отключите интернет и загрузите файл. Всё посчитается. Код открыт, его можно прочитать или запустить у
      себя.
    </p>
  </section>

  <footer>Неофициальный проект, не связан с Telegram.</footer>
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
    align-items: baseline;
    font-size: 15px;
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
