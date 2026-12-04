<script lang="ts">
  import type { Stats } from '../lib/types';
  import type { SlideDef } from '../lib/slides';
  import { createFormat, pct } from '../lib/format';
  import { chatName, textFor, type Locale } from '../lib/i18n';
  import { fit } from '../lib/fit';

  let { s, def, locale }: { s: Stats; def: SlideDef; locale: Locale } = $props();

  const t = $derived(textFor(locale));
  const { count, dayLabel, decimal, duration, monthInitial, monthName, noun, num, shortDays, tsLabel, weekday } = $derived(createFormat(locale));
  const people = $derived(s.people.map((p) => p.name ? p : { ...p, name: t('Удалённый аккаунт', 'Deleted Account') }));
  const nameOf = (idx: number) => people.find((p) => p.idx === idx)?.name ?? '';
  const year = $derived(s.period === 'all' ? t('всё время', 'all time') : String(s.period));
  const yearIn = $derived(s.period === 'all' ? t('за всё время', 'across your entire chat') : t(`за ${s.period}`, `in ${s.period}`));
  const a = $derived(people[0]);
  const b = $derived(people[1]);
  const displayChat = $derived(chatName(locale, s.chatName, s.chatType));
  const title = $derived(s.isGroup || !b ? displayChat : t(`${a.name} и ${b.name}`, `${a.name} & ${b.name}`));

  const maxHeat = $derived(Math.max(1, ...s.heatmap.flat()));
  const maxTl = $derived(Math.max(1, ...s.timeline.map((x) => x.count)));
  const bestTl = $derived(s.timeline.reduce((best, x, i) => (x.count > s.timeline[best].count ? i : best), 0));

  const byStarts = $derived([...people].sort((x, y) => y.starts - x.starts));
  const byLast = $derived([...people].sort((x, y) => y.lastWord - x.lastWord));
  const byReply = $derived(
    people.filter((p) => p.replies >= 10 && p.medianReplySec !== null).sort((x, y) => x.medianReplySec! - y.medianReplySec!).slice(0, 5),
  );
  const waits = $derived(byReply.filter((p) => p.medianFirstReplySec !== null).slice(0, s.isGroup ? 3 : 2));
  const byNight = $derived(people.filter((p) => p.messages >= 20).sort((x, y) => y.night / y.messages - x.night / x.messages)[0]);
  const byVoice = $derived([...people].sort((x, y) => y.voiceSeconds - x.voiceSeconds)[0]);
  const byFunny = $derived([...people].sort((x, y) => y.laughsCaused - x.laughsCaused));
  const byLaughs = $derived([...people].sort((x, y) => y.laughs - x.laughs)[0]);
  const sigs = $derived(people.filter((p) => p.signatureWord).slice(0, 4));
  const pages = $derived(Math.max(1, Math.round(s.totals.words / 250)));
  const perDay = $derived(s.totals.spanDays ? s.totals.messages / s.totals.spanDays : 0);
  const maxRank = $derived(Math.max(1, ...people.slice(0, 6).map((p) => p.messages)));
  const noms = $derived(def.key === 'nominations2' ? s.nominations.slice(4, 8) : s.nominations.slice(0, 4));
  const awards = $derived({
    flood: [t('Главный флудер', 'Most talkative'), (n: number) => count(n, 'message')],
    voice: [t('Король голосовых', 'Voice note champion'), (n: number) => t(`${count(n / 60, 'minute')} голосом`, `${count(n / 60, 'minute')} of voice notes`)],
    night: [t('Ночной житель', 'Night owl'), (n: number) => t(`${pct(n)} сообщений с полуночи до шести`, `${pct(n)} of messages between midnight and 6 a.m.`)],
    sticker: [t('Стикерный маньяк', 'Sticker fan'), (n: number) => count(n, 'sticker')],
    writer: [t('Писатель', 'The novelist'), (n: number) => t(`${decimal(n)} слова в среднем на сообщение`, `${decimal(n)} words per message on average`)],
    funny: [t('Главный юморист', 'Class clown'), (n: number) => t(`чат смеялся ${count(n, 'time')}`, `made the chat laugh ${count(n, 'time')}`)],
    starter: [t('Заводила', 'Conversation starter'), (n: number) => t(`первое сообщение в ${count(n, 'inConversation')}`, `started ${count(n, 'conversation')}`)],
    star: [t('Звезда реакций', 'Reaction magnet'), (n: number) => count(n, 'reaction')],
  } satisfies Record<string, [string, (value: number) => string]>);

  const tenderTop = $derived.by(() => {
    const sum = (k: 'love' | 'thanks' | 'sorry') => people.reduce((x, p) => x + p[k], 0);
    const opts = [
      { n: sum('love'), label: t('«люблю», «скучаю» и «обожаю»', 'you said something sweet') },
      { n: sum('thanks'), label: t('«спасибо» и «спс»', 'you said thanks') },
      { n: sum('sorry'), label: t('«прости», «извини» и «сорян»', 'you said sorry') },
    ];
    return opts[0].n >= 5 ? opts[0] : opts.reduce((a, o) => (o.n > a.n ? o : a));
  });

  const wordSize = (i: number) => [40, 34, 30, 26, 24, 22, 20, 20, 18, 18][i] ?? 18;
  const heatAlpha = (v: number) => (v === 0 ? 0.08 : 0.22 + 0.78 * Math.sqrt(v / maxHeat));
</script>

<div class="card" style:background={def.bg} style:color={def.fg} data-key={def.key}>
  <div class="body">
    {#if def.key === 'intro'}
      <p class="kicker">{s.period === 'all' ? t('Итоги переписки', 'Chat recap') : t('Итоги года', 'Year in review')}</p>
      <h2 class="title" use:fit={{ max: 54, min: 24, key: title }}>{title}</h2>
      <div class="bubbles">
        <div class="b in">{s.period === 'all' ? t('Вся ваша переписка', 'Your whole chat history') : t(`Ваш ${s.period} в одном чате`, `Your ${s.period} in one chat`)}</div>
        {#if s.isGroup}
          <div class="b in">{count(people.length, 'participant')}, {count(s.totals.messages, 'message')}</div>
        {/if}
        <div class="b out">{t('ну давай, показывай', 'let’s see it')}</div>
      </div>
      <p class="tap" data-noexport>{t('Нажимайте справа, чтобы листать', 'Tap the right side to continue')}</p>
    {:else if def.key === 'total'}
      <p class="kicker">{s.isGroup ? t('В чате написали', 'The group sent') : t('Вы написали друг другу', 'You sent each other')} {yearIn}</p>
      <div class="huge" use:fit={{ max: 112, min: 40, key: s.totals.messages }}>{num(s.totals.messages)}</div>
      <p class="label">{noun(s.totals.messages, 'message')}</p>
      <div class="bubbles">
        <div class="b in">{t(`Это ${count(s.totals.words, 'word')}, примерно ${count(pages, 'page')} книги`, `That’s ${count(s.totals.words, 'word')}, or about ${count(pages, 'page')} of a book`)}</div>
        <div class="b in">{t(`В среднем ${num(perDay)} в день. Переписывались ${count(s.totals.activeDays, 'day')} из ${num(s.totals.spanDays)}`, `${num(perDay)} a day on average. You chatted on ${count(s.totals.activeDays, 'day')} out of ${num(s.totals.spanDays)}`)}</div>
      </div>
    {:else if def.key === 'share'}
      <p class="kicker">{t('Кто пишет больше', 'Who texts more')}</p>
      <div class="split">
        {#each [a, b] as p, i}
          <div class="half" style:flex-grow={p.messages}>
            <span class="pct">{pct(p.messages / (a.messages + b.messages))}</span>
          </div>
          {#if i === 0}<span class="gap"></span>{/if}
        {/each}
      </div>
      <div class="pair">
        <div><b>{a.name}</b><br />{count(a.messages, 'message')}</div>
        <div class="right"><b>{b.name}</b><br />{count(b.messages, 'message')}</div>
      </div>
      <div class="bubbles">
        {#if a.messages - b.messages < Math.max(20, a.messages * 0.03)}
          <div class="b in">{t('Почти поровну. Идеальный баланс', 'Almost even. Well balanced.')}</div>
        {:else}
          <div class="b in">{t(`${a.name} пишет больше: разница ${count(a.messages - b.messages, 'message')}`, `${a.name} sent ${count(a.messages - b.messages, 'message')} more`)}</div>
        {/if}
        <div class="b out">
          {a.avgWords >= b.avgWords ? a.name : b.name}{t(' пишет длиннее: ', ' writes longer messages: ')}{decimal(Math.max(a.avgWords, b.avgWords))}{t(' слова на сообщение', ' words per message')}
        </div>
      </div>
    {:else if def.key === 'rank'}
      <p class="kicker">{t('Самые болтливые', 'Most talkative')}</p>
      <ol class="rank">
        {#each people.slice(0, 6) as p}
          <li>
            <div class="rank-row"><span class="rank-name">{p.name}</span><span>{num(p.messages)}</span></div>
            <div class="bar" style:width="{(p.messages / maxRank) * 100}%"></div>
          </li>
        {/each}
      </ol>
      {#if people.length > 6}
        <p class="note">{t('И ещё', 'And')} {count(people.length - 6, 'participant')}{t('', ' more')}</p>
      {/if}
    {:else if def.key === 'starts'}
      <p class="kicker">{t('Кто пишет первым', 'Who texts first')}</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: byStarts[0].name }}>{byStarts[0].name}</h2>
      <p class="label">{t('начинает', 'starts')} {count(byStarts[0].starts, 'conversation')} {t('из', 'out of')} {num(s.totals.conversations)}</p>
      <div class="bubbles">
        {#each byStarts.slice(1, s.isGroup ? 3 : 2) as p}
          <div class="b in">{p.name}: {count(p.starts, 'conversation')}</div>
        {/each}
        <div class="b out">{byLast[0].idx === byStarts[0].idx ? t('Последнее слово тоже чаще пишет', 'Also most likely to have the last word:') : t('А последнее слово чаще пишет', 'Most likely to have the last word:')} {byLast[0].name}</div>
      </div>
      <p class="note">{t('Разговор: сообщения без пауз дольше шести часов.', 'Messages separated by a six-hour gap count as a new conversation.')}</p>
    {:else if def.key === 'reply'}
      <p class="kicker">{t('Скорость ответа', 'Reply times')}</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: byReply[0].name }}>{byReply[0].name}</h2>
      <p class="label">{s.isGroup ? t('отвечает быстрее всех', 'replies the fastest') : t('отвечает быстрее', 'replies faster')}</p>
      <div class="times">
        {#each byReply as p}
          <div class="time-row"><span>{p.name}</span><b>{duration(p.medianReplySec!)}</b></div>
        {/each}
      </div>
      {#if waits.length}
        <p class="sub-k">{t('А если написать после паузы, ждать ответа', 'And if you text after a break')}</p>
        <div class="times tight">
          {#each waits as p}
            <div class="time-row"><span>{p.name}</span><b>{duration(p.medianFirstReplySec!)}</b></div>
          {/each}
        </div>
      {/if}
      <p class="note">{t('Типичное время ответа в разговоре и на первое сообщение после паузы от шести часов.', 'Typical reply times during an active conversation and after a gap of six hours or more.')}</p>
    {:else if def.key === 'clock'}
      <p class="kicker">{t('Когда вы пишете', 'When you chat')}</p>
      <div class="huge mid">{String(s.peakHour).padStart(2, '0')}:00</div>
      <p class="label">{t('самый болтливый час', 'busiest hour')}</p>
      <div class="heat" role="img" aria-label={t('Активность по дням недели и часам', 'Chat activity by weekday and hour')}>
        {#each s.heatmap as row, d}
          <span class="dow">{shortDays[d]}</span>
          {#each row as v}
            <span class="cell" style:opacity={heatAlpha(v)}></span>
          {/each}
        {/each}
        <span></span>
        {#each [0, 6, 12, 18] as h}<span class="hr" style:grid-column="span 6">{h}</span>{/each}
      </div>
      <div class="bubbles">
        <div class="b in">{t(`${pct(s.nightShare)} сообщений с полуночи до шести утра`, `${pct(s.nightShare)} of messages between midnight and 6 a.m.`)}</div>
        {#if byNight && people.length > 1 && byNight.night > 0}
          <div class="b out">{t('Главная сова:', 'Biggest night owl:')} {byNight.name}</div>
        {/if}
      </div>
    {:else if def.key === 'timeline'}
      <p class="kicker">{s.period === 'all' ? t('По годам', 'By year') : t('По месяцам', 'By month')}</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: bestTl }}>{s.period === 'all' ? s.timeline[bestTl].label : monthName(bestTl)}</h2>
      <p class="label">{s.period === 'all' ? t('самый болтливый год', 'busiest year') : t('самый болтливый месяц', 'busiest month')}: {count(s.timeline[bestTl].count, 'message')}</p>
      <div class="bars" style:grid-template-columns="repeat({s.timeline.length}, 1fr)">
        {#each s.timeline as x, i}
          <div class="col">
            <div class="col-bar" class:best={i === bestTl} style:height="{(x.count / maxTl) * 100}%"></div>
            <span>{s.period === 'all' ? x.label.slice(2) : monthInitial(i)}</span>
          </div>
        {/each}
      </div>
    {:else if def.key === 'day' && s.busiestDay}
      <p class="kicker">{t('Самый жаркий день', 'Busiest day')}</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: s.busiestDay.day }}>{dayLabel(s.busiestDay.day)}</h2>
      <p class="label">{weekday(s.busiestDay.day)}</p>
      <div class="huge" use:fit={{ max: 96, min: 40, key: s.busiestDay.count }}>{num(s.busiestDay.count)}</div>
      <p class="label">{noun(s.busiestDay.count, 'message')} {t('за один день', 'in one day')}</p>
      {#if s.busiestDay.topWord}
        <div class="bubbles"><div class="b in">{t(`Главное слово дня: «${s.busiestDay.topWord}»`, `Top word: “${s.busiestDay.topWord}”`)}</div></div>
      {/if}
    {:else if def.key === 'streak' && s.longestStreak}
      <p class="kicker">{t('Без перерыва', 'Longest streak')}</p>
      <div class="huge" use:fit={{ max: 112, min: 40, key: s.longestStreak.days }}>{s.longestStreak.days}</div>
      <p class="label">{noun(s.longestStreak.days, 'day')} {t('подряд в переписке', 'in a row chatting')}</p>
      <div class="bubbles">
        <div class="b in">{t('С', 'From')} {dayLabel(s.longestStreak.from)} {t('по', 'to')} {dayLabel(s.longestStreak.to)}</div>
        {#if s.longestSilence && s.longestSilence.hours >= 24}
          <div class="b out">{t('Самая долгая пауза:', 'Longest quiet spell:')} {duration(s.longestSilence.hours * 3600)}</div>
        {/if}
      </div>
    {:else if def.key === 'words'}
      <p class="kicker">{s.period === 'all' ? t('Слова переписки', 'Top words') : t('Слова года', 'Words of the year')}</p>
      <div class="cloud">
        {#each s.topWords.slice(0, 9) as [w, c], i}
          <span class="chip" style:font-size="{wordSize(i)}px" style:transform="rotate({[-3, 2, -1, 3, -2, 1, -3, 2, 0][i]}deg)">
            {w}<small>{num(c)}</small>
          </span>
        {/each}
      </div>
      {#if sigs.length}
        <p class="sub-k">{t('У каждого своё словечко', 'Everyone has a favorite word')}</p>
        <div class="times">
          {#each sigs as p}
            <div class="time-row"><span>{p.name}</span><b>{t(`«${p.signatureWord}»`, `“${p.signatureWord}”`)}</b></div>
          {/each}
        </div>
      {/if}
    {:else if def.key === 'emoji'}
      <p class="kicker">{s.period === 'all' ? t('Эмодзи переписки', 'Top emoji') : t('Эмодзи года', 'Emoji of the year')}</p>
      {#if s.topEmoji.length}
        <div class="emoji-big">{s.topEmoji[0][0]}</div>
        <p class="label">{t(`${count(s.topEmoji[0][1], 'time')} в сообщениях`, `used ${count(s.topEmoji[0][1], 'time')}`)}</p>
        <div class="emoji-row">
          {#each s.topEmoji.slice(1, 6) as [e, c]}<span>{e}<small>{num(c)}</small></span>{/each}
        </div>
      {/if}
      <div class="bubbles">
        {#if s.topStickers.length}
          <div class="b in">{t('Любимый стикер:', 'Favorite sticker:')} {s.topStickers[0][0]}, {count(s.topStickers[0][1], 'time')}. {t(`Всего ${count(s.totals.stickers, 'sticker')}`, `${count(s.totals.stickers, 'sticker')} in total`)}</div>
        {/if}
        {#if s.topReactions.length}
          <div class="b out">{t('Реакции:', 'Reactions:')} {s.topReactions.slice(0, 4).map(([e, c]) => `${e} ${num(c)}`).join('  ')}</div>
        {/if}
      </div>
    {:else if def.key === 'voice'}
      <p class="kicker">{t('Голосом', 'Voice notes and calls')}</p>
      {#if s.totals.voiceCount}
        <div class="huge mid">{duration(s.totals.voiceSeconds)}</div>
        <p class="label">{t(`голосовых, это ${count(s.totals.voiceCount, 'message')}`, `across ${count(s.totals.voiceCount, 'message')}`)}</p>
      {/if}
      <div class="bubbles">
        {#if s.totals.voiceCount && people.length > 1}
          <div class="b in">{t('Чаще всех записывает:', 'Most time in voice notes:')} {byVoice.name}, {duration(byVoice.voiceSeconds)}</div>
        {/if}
        {#if s.totals.roundCount}
          <div class="b in">{count(s.totals.roundCount, 'video')}</div>
        {/if}
        {#if s.totals.calls}
          <div class="b out">{count(s.totals.calls, 'call')}, {duration(s.totals.callSeconds)} {t('на связи', 'on the phone')}</div>
        {/if}
      </div>
    {:else if def.key === 'laughs'}
      <p class="kicker">{t('Кто кого смешит', 'Who makes everyone laugh')}</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: byFunny[0].name }}>{byFunny[0].name}</h2>
      <p class="label">{t(`смешит чаще: после сообщений ${count(byFunny[0].laughsCaused, 'time')} звучало «ахах»`, `made the chat laugh ${count(byFunny[0].laughsCaused, 'time')}`)}</p>
      <div class="bubbles">
        {#each byFunny.slice(1, s.isGroup ? 3 : 2) as p}
          <div class="b in">{p.name}: {count(p.laughsCaused, 'time')}</div>
        {/each}
        <div class="b out">{t('А смеётся больше всех:', 'Laughs the most:')} {byLaughs.name}, {count(byLaughs.laughs, 'time')}</div>
      </div>
    {:else if def.key === 'tender'}
      <p class="kicker">{t('Нежности', 'The sweet stuff')}</p>
      <div class="huge" use:fit={{ max: 112, min: 40, key: tenderTop.n }}>{num(tenderTop.n)}</div>
      <p class="label">{noun(tenderTop.n, 'time')} {tenderTop.label}</p>
      <table class="tender">
        <thead><tr><th></th><th>{a.name}</th><th>{b.name}</th></tr></thead>
        <tbody>
          <tr><td>{t('люблю', 'love')}</td><td>{num(a.love)}</td><td>{num(b.love)}</td></tr>
          <tr><td>{t('спасибо', 'thanks')}</td><td>{num(a.thanks)}</td><td>{num(b.thanks)}</td></tr>
          <tr><td>{t('прости', 'sorry')}</td><td>{num(a.sorry)}</td><td>{num(b.sorry)}</td></tr>
        </tbody>
      </table>
    {:else if def.key === 'nominations1' || def.key === 'nominations2'}
      <p class="kicker">{s.period === 'all' ? t('Номинации чата', 'Chat awards') : t('Номинации года', 'Awards of the year')}</p>
      <div class="noms">
        {#each noms as n}
          <div class="nom">
            <span class="nom-t">{awards[n.key][0]}</span>
            <b class="nom-n">{nameOf(n.person)}</b>
            <span class="nom-v">{awards[n.key][1](n.value)}</span>
          </div>
        {/each}
      </div>
    {:else if def.key === 'first' && s.firstMessage}
      <p class="kicker">{s.period === 'all' ? t('С чего всё началось', 'How it all started') : t(`С чего начался ${s.period}`, `How ${s.period} started`)}</p>
      <div class="bubbles first">
        <div class="b in quote">
          <span class="who">{nameOf(s.firstMessage.author)}</span>
          {s.firstMessage.text}
          <span class="meta">{tsLabel(s.firstMessage.t)}</span>
        </div>
        {#if s.longestMessage && s.longestMessage.words >= 15}
          <p class="sub-k">{t('Самое длинное сообщение', 'Longest message')}</p>
          <div class="b out quote">
            <span class="who">{nameOf(s.longestMessage.author)}, {count(s.longestMessage.words, 'word')}</span>
            {s.longestMessage.preview}
            <span class="meta">{tsLabel(s.longestMessage.t)}</span>
          </div>
        {:else if s.lastMessage && s.lastMessage.t !== s.firstMessage.t}
          <p class="sub-k">{s.period === 'all' || s.period === new Date().getFullYear() ? t('А последнее на сегодня', 'The latest message') : t('А закончился он так', 'And how it ended')}</p>
          <div class="b out quote">
            <span class="who">{nameOf(s.lastMessage.author)}</span>
            {s.lastMessage.text}
            <span class="meta">{tsLabel(s.lastMessage.t)}</span>
          </div>
        {/if}
      </div>
    {:else if def.key === 'summary'}
      <p class="kicker">{s.period === 'all' ? t('Итоги за всё время', 'All-time recap') : t(`Итоги ${year}`, `${year} recap`)}</p>
      <h2 class="title small" use:fit={{ max: 34, min: 18, key: title }}>{title}</h2>
      <dl class="sum">
        <div><dt>{t('сообщений', 'messages')}</dt><dd>{num(s.totals.messages)}</dd></div>
        <div><dt>{t('слов', 'words')}</dt><dd>{num(s.totals.words)}</dd></div>
        {#if s.longestStreak}<div><dt>{t('дней подряд', 'day streak')}</dt><dd>{s.longestStreak.days}</dd></div>{/if}
        <div><dt>{t('пик активности', 'peak hour')}</dt><dd>{String(s.peakHour).padStart(2, '0')}:00</dd></div>
        {#if people.length > 1}<div><dt>{t('первым пишет', 'texts first')}</dt><dd class="txt" use:fit={{ max: 19, min: 12, key: byStarts[0].name }}>{byStarts[0].name}</dd></div>{/if}
        {#if s.topEmoji.length}<div><dt>{t('эмодзи', 'emoji')}</dt><dd>{s.topEmoji[0][0]}</dd></div>{/if}
        {#if s.totals.voiceCount}<div><dt>{t('голосовых', 'voice notes')}</dt><dd class="txt">{duration(s.totals.voiceSeconds)}</dd></div>{/if}
        {#if s.topWords.length}<div><dt>{t('слово', 'top word')}</dt><dd class="txt" use:fit={{ max: 19, min: 12, key: s.topWords[0][0] }}>{s.topWords[0][0]}</dd></div>{/if}
      </dl>
      <div class="bubbles">
        <div class="b in">{s.period === 'all' ? t('Вот это история', 'Quite a story') : t(`Это был хороший ${s.period}`, `What a year, ${s.period}`)}</div>
        <div class="b out">{s.period === 'all' ? t('и она продолжается', 'and it’s still going') : t('давай ещё', 'let’s do it again')}</div>
      </div>
    {/if}
  </div>
  <div class="foot">
    <span>{title}, {year}</span>
    <span>tg_wrapped</span>
  </div>
</div>

<style>
  .card {
    width: 360px;
    height: 640px;
    display: flex;
    flex-direction: column;
    padding: 34px 26px 18px;
    overflow: hidden;
    font-family: var(--text);
    position: relative;
  }
  .body {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .kicker {
    font-size: 16px;
    font-weight: 600;
    margin: 0 0 14px;
    opacity: 0.85;
  }
  .title {
    font-family: var(--display);
    font-weight: 400;
    font-size: 54px;
    line-height: 0.98;
    margin: 4px 0 26px;
    overflow-wrap: normal;
    hyphens: none;
  }
  .title.small {
    font-size: 34px;
    margin-bottom: 18px;
  }
  .huge {
    font-family: var(--display);
    font-size: 84px;
    line-height: 0.95;
    letter-spacing: -0.03em;
    margin: 6px 0 4px -3px;
    white-space: nowrap;
  }
  .huge.mid {
    font-size: 58px;
    white-space: normal;
  }
  .label {
    font-size: 18px;
    margin: 0 0 18px;
    line-height: 1.3;
  }
  .name-big {
    font-family: var(--display);
    font-weight: 400;
    font-size: 52px;
    line-height: 1;
    margin: 4px 0 8px;
    overflow-wrap: normal;
  }
  .note {
    margin-top: auto;
    font-size: 13px;
    opacity: 0.75;
    margin-bottom: 0;
  }
  .tap {
    margin-top: auto;
    margin-bottom: 0;
    font-size: 14px;
    opacity: 0.7;
  }
  .sub-k {
    font-size: 15px;
    font-weight: 600;
    margin: 18px 0 8px;
    opacity: 0.85;
  }

  /* Пузыри: чат как язык интерфейса */
  .bubbles {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: auto;
  }
  .b {
    max-width: 88%;
    padding: 9px 14px;
    font-size: 16px;
    line-height: 1.3;
    border-radius: 18px;
    background: var(--milk);
    color: var(--ink);
  }
  .b.in {
    align-self: flex-start;
    border-bottom-left-radius: 5px;
  }
  .b.out {
    align-self: flex-end;
    border-bottom-right-radius: 5px;
    background: var(--ink);
    color: var(--milk);
  }
  .card[data-key='intro'] .b.out,
  .card[data-key='clock'] .b.out,
  .card[data-key='nominations1'] .b.out,
  .card[data-key='streak'] .b.out {
    background: var(--lemon);
    color: var(--ink);
  }
  .quote {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 18px;
  }
  .who {
    font-size: 14px;
    font-weight: 700;
    color: var(--violet);
  }
  .b.out .who {
    color: var(--mint);
  }
  .meta {
    align-self: flex-end;
    font-size: 12px;
    opacity: 0.6;
  }
  .first {
    margin-top: 6px;
  }

  /* Доли */
  .split {
    display: flex;
    height: 210px;
    margin: 8px 0 12px;
  }
  .half {
    flex-basis: 0;
    background: var(--ink);
    border-radius: 22px 22px 22px 6px;
    display: flex;
    align-items: flex-end;
    padding: 14px;
    min-width: 72px;
  }
  .half + .gap + .half {
    background: var(--milk);
    color: var(--ink);
    border-radius: 22px 22px 6px 22px;
    justify-content: flex-end;
  }
  .gap {
    width: 6px;
  }
  .pct {
    font-family: var(--display);
    font-size: 34px;
    color: var(--milk);
  }
  .half + .gap + .half .pct {
    color: var(--ink);
  }
  .pair {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 15px;
    line-height: 1.3;
  }
  .right {
    text-align: right;
  }

  /* Рейтинг */
  .rank {
    list-style: none;
    margin: 4px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .rank-row {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font-size: 17px;
    font-weight: 600;
    margin-bottom: 5px;
  }
  .rank-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .bar {
    height: 26px;
    background: var(--ink);
    border-radius: 6px 14px 14px 6px;
    min-width: 8px;
  }

  .times {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 18px;
  }
  .times.tight {
    margin-top: 4px;
  }
  .card[data-key='reply'] .times {
    gap: 5px;
    margin-top: 6px;
  }
  .card[data-key='reply'] .time-row {
    font-size: 15px;
    padding-bottom: 4px;
  }
  .card[data-key='reply'] .time-row b {
    font-size: 17px;
  }
  .card[data-key='reply'] .sub-k {
    margin-top: 12px;
  }
  .time-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    font-size: 17px;
    border-bottom: 2px solid color-mix(in srgb, currentColor 22%, transparent);
    padding-bottom: 8px;
  }
  .time-row span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .time-row b {
    font-family: var(--display);
    font-weight: 400;
    font-size: 20px;
    white-space: nowrap;
  }

  /* Тепловая карта */
  .heat {
    display: grid;
    grid-template-columns: 22px repeat(24, minmax(0, 1fr));
    gap: 2px;
    margin: 4px 0 16px;
    font-size: 11px;
  }
  .cell {
    aspect-ratio: 1;
    border-radius: 3px;
    background: var(--lemon);
  }
  .dow,
  .hr {
    opacity: 0.7;
    line-height: 1;
    align-self: center;
  }

  /* Таймлайн */
  .bars {
    display: grid;
    gap: 5px;
    height: 250px;
    margin-top: auto;
    align-items: end;
  }
  .col {
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 6px;
    font-size: 12px;
  }
  .col-bar {
    width: 100%;
    background: var(--milk);
    border-radius: 6px 6px 3px 3px;
    min-height: 3px;
  }
  .col-bar.best {
    background: var(--ink);
  }

  /* Слова */
  .cloud {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 8px;
    align-content: flex-start;
  }
  .chip {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    background: var(--ink);
    color: var(--milk);
    padding: 4px 12px 6px;
    border-radius: 14px 14px 14px 4px;
    font-weight: 700;
    line-height: 1.1;
    max-width: 100%;
    overflow-wrap: anywhere;
  }
  .chip small {
    font-size: 12px;
    font-weight: 500;
    opacity: 0.7;
  }

  /* Эмодзи */
  .emoji-big {
    font-size: 128px;
    line-height: 1.05;
  }
  .emoji-row {
    display: flex;
    gap: 14px;
    font-size: 34px;
    margin-bottom: 8px;
  }
  .emoji-row span {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .emoji-row small {
    font-size: 12px;
    font-weight: 600;
  }

  /* Нежности */
  .tender {
    width: 100%;
    border-collapse: collapse;
    margin-top: auto;
    font-size: 17px;
  }
  .tender th {
    font-weight: 700;
    text-align: right;
    padding: 6px 0;
    max-width: 110px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tender td {
    padding: 9px 0;
    border-top: 2px solid color-mix(in srgb, currentColor 22%, transparent);
    text-align: right;
    font-family: var(--display);
    font-size: 22px;
  }
  .tender td:first-child {
    text-align: left;
    font-family: var(--text);
    font-size: 17px;
  }

  /* Номинации */
  .noms {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .nom {
    display: flex;
    flex-direction: column;
    background: var(--milk);
    color: var(--ink);
    border-radius: 18px 18px 18px 5px;
    padding: 11px 15px 12px;
  }
  .nom-t {
    font-size: 13px;
    font-weight: 700;
    color: var(--violet);
  }
  .nom-n {
    font-family: var(--display);
    font-weight: 400;
    font-size: 24px;
    line-height: 1.15;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .nom-v {
    font-size: 14px;
  }

  /* Итог */
  .sum {
    margin-bottom: 16px !important;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 0;
  }
  .sum div {
    background: var(--ink);
    color: var(--milk);
    border-radius: 16px 16px 16px 5px;
    padding: 10px 14px 12px;
    min-width: 0;
  }
  .sum dt {
    font-size: 13px;
    opacity: 0.75;
  }
  .sum dd {
    margin: 2px 0 0;
    font-family: var(--display);
    font-size: 26px;
    line-height: 1.1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sum dd.txt {
    font-size: 19px;
    padding-top: 4px;
  }

  .foot {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 12px;
    opacity: 0.7;
    padding-top: 12px;
  }
  .foot span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
