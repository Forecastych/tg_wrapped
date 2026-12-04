<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import { chatName, textFor, type Locale } from '../lib/i18n';
  import { toPng } from 'html-to-image';
  import Slide from './Slide.svelte';
  import { buildSlides } from '../lib/slides';
  import type { Period, Stats } from '../lib/types';

  let {
    locale,
    languageSwitch,
    stats,
    onPeriod,
    onBack,
    backLabel,
    periodBusy = false,
  }: {
    locale: Locale;
    languageSwitch: Snippet;
    stats: Stats;
    onPeriod: (p: Period) => void;
    onBack: () => void;
    backLabel: string;
    periodBusy?: boolean;
  } = $props();

  const t = $derived(textFor(locale));

  const slides = $derived(buildSlides(stats));
  let i = $state(0);
  let stageW = $state(0);
  let stageH = $state(0);
  let still = $state(false);
  let saving = $state(false);
  let toast = $state<string | null>(null);
  let cardEl = $state<HTMLDivElement>();

  const scale = $derived(stageW && stageH ? Math.min(stageW / 360, stageH / 654, 1.5) : 1);
  const canShare = typeof navigator !== 'undefined' && 'canShare' in navigator;

  function go(d: number) {
    i = Math.max(0, Math.min(slides.length - 1, i + d));
  }

  function onKey(e: KeyboardEvent) {
    const target = e.target as HTMLElement;
    if (target.closest?.('select, input') || (e.key === ' ' && target.closest?.('button, a'))) return;
    if (e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'Escape') onBack();
  }

  let downX = 0;
  function pointerDown(e: PointerEvent) {
    downX = e.clientX;
  }
  function pointerUp(e: PointerEvent) {
    const dx = e.clientX - downX;
    if (Math.abs(dx) > 40) return go(dx < 0 ? 1 : -1);
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    go(e.clientX - r.left < r.width * 0.35 ? -1 : 1);
  }

  const TR: Record<string, string> = Object.fromEntries(
    'а:a б:b в:v г:g д:d е:e ё:e ж:zh з:z и:i й:y к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:ts ч:ch ш:sh щ:sch ъ: ы:y ь: э:e ю:yu я:ya'
      .split(' ')
      .map((p) => p.split(':')),
  );
  const slug = (x: string) =>
    [...x.toLowerCase()]
      .map((c) => TR[c] ?? c)
      .join('')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'chat';

  async function render(): Promise<Blob> {
    const node = cardEl?.querySelector('.card') as HTMLElement;
    still = true;
    await tick();
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    try {
      const url = await toPng(node, { pixelRatio: 3, cacheBust: false });
      return await (await fetch(url)).blob();
    } finally {
      still = false;
    }
  }

  function flash(t: string) {
    toast = t;
    setTimeout(() => (toast = null), 2200);
  }

  async function save() {
    if (saving) return;
    saving = true;
    try {
      const blob = await render();
      const name = `${t('itogi', 'wrapped')}-${slug(chatName(locale, stats.chatName, stats.chatType))}-${stats.period}-${i + 1}.png`;
      const file = new File([blob], name, { type: 'image/png' });
      if (canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => {});
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        flash(t('Картинка сохранена', 'Image saved'));
      }
    } catch {
      flash(t('Не получилось сохранить картинку', 'Could not save the image'));
    } finally {
      saving = false;
    }
  }

  function changePeriod(e: Event) {
    const v = (e.currentTarget as HTMLSelectElement).value;
    onPeriod(v === 'all' ? 'all' : Number(v));
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="story">
  <div class="top">
    <button class="ghost" onclick={onBack}>← {backLabel}</button>
    <label class="period">
      <span class="sr">{t('Период', 'Period')}</span>
      <select value={String(stats.period)} onchange={changePeriod} disabled={periodBusy}>
        {#each [...stats.years].reverse() as y}<option value={String(y)}>{y}</option>{/each}
        {#if stats.years.length > 1}<option value="all">{t('Всё время', 'All time')}</option>{/if}
      </select>
    </label>
    {@render languageSwitch()}
  </div>

  <div class="stage" bind:clientWidth={stageW} bind:clientHeight={stageH}>
    <div class="scaled" style:width="{360 * scale}px" style:height="{(640 + 14) * scale}px">
      <div class="inner" style:transform="scale({scale})">
        <div class="progress" aria-hidden="true">
          {#each slides as _, k}<span class:done={k <= i}></span>{/each}
        </div>
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="tapzone" class:still bind:this={cardEl} onpointerdown={pointerDown} onpointerup={pointerUp}>
          {#key i}
            <Slide s={stats} def={slides[i]} {locale} />
          {/key}
        </div>
      </div>
    </div>
  </div>

  <div class="bottom">
    <button class="nav" onclick={() => go(-1)} disabled={i === 0} aria-label={t('Назад', 'Previous')}>‹</button>
    <button class="save" onclick={save} disabled={saving}>{saving ? t('Рисуем…', 'Rendering…') : t('Сохранить картинку', 'Save image')}</button>
    <button class="nav" onclick={() => go(1)} disabled={i === slides.length - 1} aria-label={t('Дальше', 'Next')}>›</button>
  </div>
  <p class="count" aria-live="polite">{t(`${i + 1} из ${slides.length}`, `${i + 1} of ${slides.length}`)}</p>

  {#if toast}<div class="toast" role="status">{toast}</div>{/if}
</div>

<style>
  .story {
    height: 100dvh;
    display: flex;
    flex-direction: column;
    background: var(--violet-deep);
    padding: 12px 16px calc(10px + env(safe-area-inset-bottom));
    overflow: hidden;
  }
  .top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    max-width: 560px;
    width: 100%;
    margin: 0 auto 10px;
  }
  .ghost {
    background: none;
    border: 0;
    padding: 8px 0;
    opacity: 0.9;
  }
  .period select {
    appearance: none;
    background: var(--ink);
    border: 0;
    border-radius: 999px;
    padding: 8px 34px 8px 16px;
    font-weight: 600;
    background-image: linear-gradient(45deg, transparent 50%, var(--milk) 50%), linear-gradient(135deg, var(--milk) 50%, transparent 50%);
    background-position: calc(100% - 18px) 55%, calc(100% - 13px) 55%;
    background-size: 5px 5px;
    background-repeat: no-repeat;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
  .stage {
    flex: 1;
    min-height: 0;
    display: grid;
    place-items: center;
  }
  .scaled {
    position: relative;
  }
  .inner {
    width: 360px;
    transform-origin: top left;
    position: absolute;
    top: 0;
    left: 0;
  }
  .progress {
    display: flex;
    gap: 3px;
    height: 4px;
    margin-bottom: 10px;
  }
  .progress span {
    flex: 1;
    border-radius: 2px;
    background: color-mix(in srgb, var(--milk) 28%, transparent);
  }
  .progress span.done {
    background: var(--milk);
  }
  .tapzone {
    border-radius: 26px;
    overflow: hidden;
    cursor: pointer;
    user-select: none;
    touch-action: pan-y;
    box-shadow: 0 18px 50px rgb(20 8 60 / 0.45);
  }
  .tapzone :global(.b) {
    animation: pop 0.4s cubic-bezier(0.2, 1.4, 0.4, 1) backwards;
  }
  .tapzone :global(.b:nth-child(2)) {
    animation-delay: 0.25s;
  }
  .tapzone :global(.b:nth-child(3)) {
    animation-delay: 0.5s;
  }
  .tapzone :global(.b:nth-child(n + 4)) {
    animation-delay: 0.7s;
  }
  .tapzone.still :global(*) {
    animation: none !important;
  }
  .tapzone.still :global([data-noexport]) {
    visibility: hidden;
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.94);
    }
  }
  .bottom {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 14px;
    margin-top: 12px;
  }
  .nav {
    width: 46px;
    height: 46px;
    border-radius: 50%;
    border: 2px solid color-mix(in srgb, var(--milk) 45%, transparent);
    background: transparent;
    font-size: 26px;
    line-height: 1;
    padding-bottom: 3px;
  }
  .nav:disabled {
    opacity: 0.3;
    cursor: default;
  }
  .save {
    border: 0;
    background: var(--lemon);
    color: var(--ink);
    font-weight: 700;
    font-size: 16px;
    padding: 13px 24px;
    border-radius: 999px 999px 999px 8px;
  }
  .save:disabled {
    cursor: progress;
    opacity: 0.85;
  }
  .count {
    text-align: center;
    font-size: 13px;
    opacity: 0.65;
    margin: 8px 0 0;
  }
  .toast {
    position: fixed;
    left: 50%;
    bottom: 90px;
    transform: translateX(-50%);
    background: var(--ink);
    padding: 10px 18px;
    border-radius: 999px;
    font-size: 15px;
  }
</style>
