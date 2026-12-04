<script lang="ts">
  import { textFor, type Locale } from '../lib/i18n';

  let { locale, onChange }: { locale: Locale; onChange: (locale: Locale) => void } = $props();
  const t = $derived(textFor(locale));
</script>

<div class="languages" role="group" aria-label={t('Язык', 'Language')}>
  <button type="button" lang="ru" aria-label="Русский" aria-pressed={locale === 'ru'} onclick={() => onChange('ru')}>RU</button>
  <button type="button" lang="en" aria-label="English" aria-pressed={locale === 'en'} onclick={() => onChange('en')}>EN</button>
</div>

<style>
  .languages {
    flex: none;
    display: inline-flex;
    border: 1px solid rgb(251 248 255 / 45%);
    border-radius: 999px;
    padding: 2px;
    gap: 2px;
  }
  button {
    background: transparent;
    border: 0;
    border-radius: 999px;
    padding: 4px 8px;
    font-size: 13px;
    font-weight: 700;
  }
  button[aria-pressed='true'] {
    background: var(--milk);
    color: var(--ink);
  }
</style>
