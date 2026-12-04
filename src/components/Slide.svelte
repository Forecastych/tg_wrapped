<script lang="ts">
  import type { Stats } from '../lib/types';
  import type { SlideDef } from '../lib/slides';
  import { count, dayLabel, dowName, duration, monthName, num, pct, tsLabel } from '../lib/format';
  import { plural } from '../lib/stats';
  import { fit } from '../lib/fit';

  let { s, def }: { s: Stats; def: SlideDef } = $props();

  const nameOf = (idx: number) => s.people.find((p) => p.idx === idx)?.name ?? '';
  const year = $derived(s.period === 'all' ? 'всё время' : String(s.period));
  const yearIn = $derived(s.period === 'all' ? 'за всё время' : `за ${s.period}`);
  const a = $derived(s.people[0]);
  const b = $derived(s.people[1]);
  const title = $derived(s.isGroup || !b ? s.chatName : `${a.name} и ${b.name}`);

  const maxHeat = $derived(Math.max(1, ...s.heatmap.flat()));
  const maxTl = $derived(Math.max(1, ...s.timeline.map((x) => x.count)));
  const bestTl = $derived(s.timeline.reduce((best, x, i) => (x.count > s.timeline[best].count ? i : best), 0));

  const byStarts = $derived([...s.people].sort((x, y) => y.starts - x.starts));
  const byLast = $derived([...s.people].sort((x, y) => y.lastWord - x.lastWord));
  const byReply = $derived(
    s.people.filter((p) => p.replies >= 10 && p.medianReplySec !== null).sort((x, y) => x.medianReplySec! - y.medianReplySec!).slice(0, 5),
  );
  const waits = $derived(byReply.filter((p) => p.medianFirstReplySec !== null).slice(0, s.isGroup ? 3 : 2));
  const byNight = $derived(s.people.filter((p) => p.messages >= 20).sort((x, y) => y.night / y.messages - x.night / x.messages)[0]);
  const byVoice = $derived([...s.people].sort((x, y) => y.voiceSeconds - x.voiceSeconds)[0]);
  const byFunny = $derived([...s.people].sort((x, y) => y.laughsCaused - x.laughsCaused));
  const byLaughs = $derived([...s.people].sort((x, y) => y.laughs - x.laughs)[0]);
  const sigs = $derived(s.people.filter((p) => p.signatureWord).slice(0, 4));
  const pages = $derived(Math.max(1, Math.round(s.totals.words / 250)));
  const perDay = $derived(s.totals.spanDays ? s.totals.messages / s.totals.spanDays : 0);
  const maxRank = $derived(Math.max(1, ...s.people.slice(0, 6).map((p) => p.messages)));
  const noms = $derived(def.key === 'nominations2' ? s.nominations.slice(4, 8) : s.nominations.slice(0, 4));
  const tenderTop = $derived.by(() => {
    const sum = (k: 'love' | 'thanks' | 'sorry') => s.people.reduce((x, p) => x + p[k], 0);
    const opts = [
      { n: sum('love'), label: '«люблю», «скучаю» и «обожаю»' },
      { n: sum('thanks'), label: '«спасибо» и «спс»' },
      { n: sum('sorry'), label: '«прости», «извини» и «сорян»' },
    ];
    return opts[0].n >= 5 ? opts[0] : opts.reduce((a, o) => (o.n > a.n ? o : a));
  });

  const wordSize = (i: number) => [40, 34, 30, 26, 24, 22, 20, 20, 18, 18][i] ?? 18;
  const heatAlpha = (v: number) => (v === 0 ? 0.08 : 0.22 + 0.78 * Math.sqrt(v / maxHeat));
</script>

<div class="card" style:background={def.bg} style:color={def.fg} data-key={def.key}>
  <div class="body">
    {#if def.key === 'intro'}
      <p class="kicker">Итоги {s.period === 'all' ? 'переписки' : 'года'}</p>
      <h2 class="title" use:fit={{ max: 54, min: 24, key: title }}>{title}</h2>
      <div class="bubbles">
        <div class="b in">{s.period === 'all' ? 'Вся ваша переписка' : `Ваш ${s.period} в одном чате`}</div>
        {#if s.isGroup}
          <div class="b in">{count(s.people.length, 'участник', 'участника', 'участников')}, {count(s.totals.messages, 'сообщение', 'сообщения', 'сообщений')}</div>
        {/if}
        <div class="b out">ну давай, показывай</div>
      </div>
      <p class="tap" data-noexport>Нажимайте справа, чтобы листать</p>
    {:else if def.key === 'total'}
      <p class="kicker">{s.isGroup ? 'В чате написали' : 'Вы написали друг другу'} {yearIn}</p>
      <div class="huge" use:fit={{ max: 112, min: 40, key: s.totals.messages }}>{num(s.totals.messages)}</div>
      <p class="label">{plural(s.totals.messages, 'сообщение', 'сообщения', 'сообщений')}</p>
      <div class="bubbles">
        <div class="b in">Это {count(s.totals.words, 'слово', 'слова', 'слов')}, примерно {count(pages, 'страница', 'страницы', 'страниц')} книги</div>
        <div class="b in">В среднем {num(perDay)} в день. Переписывались {s.totals.activeDays} {plural(s.totals.activeDays, 'день', 'дня', 'дней')} из {s.totals.spanDays}</div>
      </div>
    {:else if def.key === 'share'}
      <p class="kicker">Кто пишет больше</p>
      <div class="split">
        {#each [a, b] as p, i}
          <div class="half" style:flex-grow={p.messages}>
            <span class="pct">{pct(p.messages / (a.messages + b.messages))}</span>
          </div>
          {#if i === 0}<span class="gap"></span>{/if}
        {/each}
      </div>
      <div class="pair">
        <div><b>{a.name}</b><br />{count(a.messages, 'сообщение', 'сообщения', 'сообщений')}</div>
        <div class="right"><b>{b.name}</b><br />{count(b.messages, 'сообщение', 'сообщения', 'сообщений')}</div>
      </div>
      <div class="bubbles">
        {#if a.messages - b.messages < Math.max(20, a.messages * 0.03)}
          <div class="b in">Почти поровну. Идеальный баланс</div>
        {:else}
          <div class="b in">{a.name} пишет больше: разница {count(a.messages - b.messages, 'сообщение', 'сообщения', 'сообщений')}</div>
        {/if}
        <div class="b out">
          Длиннее пишет {a.avgWords >= b.avgWords ? a.name : b.name}: {(a.avgWords >= b.avgWords ? a.avgWords : b.avgWords).toFixed(1).replace('.', ',')} слова на сообщение
        </div>
      </div>
    {:else if def.key === 'rank'}
      <p class="kicker">Самые болтливые</p>
      <ol class="rank">
        {#each s.people.slice(0, 6) as p}
          <li>
            <div class="rank-row"><span class="rank-name">{p.name}</span><span>{num(p.messages)}</span></div>
            <div class="bar" style:width="{(p.messages / maxRank) * 100}%"></div>
          </li>
        {/each}
      </ol>
      {#if s.people.length > 6}
        <p class="note">И ещё {count(s.people.length - 6, 'участник', 'участника', 'участников')}</p>
      {/if}
    {:else if def.key === 'starts'}
      <p class="kicker">Кто пишет первым</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: byStarts[0].name }}>{byStarts[0].name}</h2>
      <p class="label">начинает {count(byStarts[0].starts, 'разговор', 'разговора', 'разговоров')} из {num(s.totals.conversations)}</p>
      <div class="bubbles">
        {#each byStarts.slice(1, s.isGroup ? 3 : 2) as p}
          <div class="b in">{p.name}: {count(p.starts, 'разговор', 'разговора', 'разговоров')}</div>
        {/each}
        <div class="b out">{byLast[0].name === byStarts[0].name ? 'Последнее слово тоже чаще пишет' : 'А последнее слово чаще пишет'} {byLast[0].name}</div>
      </div>
      <p class="note">Разговор: сообщения без пауз дольше шести часов.</p>
    {:else if def.key === 'reply'}
      <p class="kicker">Скорость ответа</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: byReply[0].name }}>{byReply[0].name}</h2>
      <p class="label">отвечает быстрее {s.isGroup ? 'всех' : ''}</p>
      <div class="times">
        {#each byReply as p}
          <div class="time-row"><span>{p.name}</span><b>{duration(p.medianReplySec!)}</b></div>
        {/each}
      </div>
      {#if waits.length}
        <p class="sub-k">А если написать после паузы, ждать ответа</p>
        <div class="times tight">
          {#each waits as p}
            <div class="time-row"><span>{p.name}</span><b>{duration(p.medianFirstReplySec!)}</b></div>
          {/each}
        </div>
      {/if}
      <p class="note">Типичное время ответа в разговоре и на первое сообщение после паузы от шести часов.</p>
    {:else if def.key === 'clock'}
      <p class="kicker">Когда вы пишете</p>
      <div class="huge mid">{String(s.peakHour).padStart(2, '0')}:00</div>
      <p class="label">самый болтливый час</p>
      <div class="heat" role="img" aria-label="Активность по дням недели и часам">
        {#each s.heatmap as row, d}
          <span class="dow">{['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'][d]}</span>
          {#each row as v}
            <span class="cell" style:opacity={heatAlpha(v)}></span>
          {/each}
        {/each}
        <span></span>
        {#each [0, 6, 12, 18] as h}<span class="hr" style:grid-column="span 6">{h}</span>{/each}
      </div>
      <div class="bubbles">
        <div class="b in">{pct(s.nightShare)} сообщений с полуночи до шести утра</div>
        {#if byNight && s.people.length > 1 && byNight.night > 0}
          <div class="b out">Главная сова: {byNight.name}</div>
        {/if}
      </div>
    {:else if def.key === 'timeline'}
      <p class="kicker">{s.period === 'all' ? 'По годам' : 'По месяцам'}</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: bestTl }}>{s.period === 'all' ? s.timeline[bestTl].label : monthName(bestTl)}</h2>
      <p class="label">самый болтливый {s.period === 'all' ? 'год' : 'месяц'}: {count(s.timeline[bestTl].count, 'сообщение', 'сообщения', 'сообщений')}</p>
      <div class="bars" style:grid-template-columns="repeat({s.timeline.length}, 1fr)">
        {#each s.timeline as x, i}
          <div class="col">
            <div class="col-bar" class:best={i === bestTl} style:height="{(x.count / maxTl) * 100}%"></div>
            <span>{s.period === 'all' ? x.label.slice(2) : x.label.slice(0, 1)}</span>
          </div>
        {/each}
      </div>
    {:else if def.key === 'day' && s.busiestDay}
      <p class="kicker">Самый жаркий день</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: s.busiestDay.day }}>{dayLabel(s.busiestDay.day)}</h2>
      <p class="label">{dowName((new Date(s.busiestDay.day * 86400000).getUTCDay() + 6) % 7)}</p>
      <div class="huge" use:fit={{ max: 96, min: 40, key: s.busiestDay.count }}>{num(s.busiestDay.count)}</div>
      <p class="label">{plural(s.busiestDay.count, 'сообщение', 'сообщения', 'сообщений')} за один день</p>
      {#if s.busiestDay.topWord}
        <div class="bubbles"><div class="b in">Главное слово дня: «{s.busiestDay.topWord}»</div></div>
      {/if}
    {:else if def.key === 'streak' && s.longestStreak}
      <p class="kicker">Без перерыва</p>
      <div class="huge" use:fit={{ max: 112, min: 40, key: s.longestStreak.days }}>{s.longestStreak.days}</div>
      <p class="label">{plural(s.longestStreak.days, 'день', 'дня', 'дней')} подряд в переписке</p>
      <div class="bubbles">
        <div class="b in">С {dayLabel(s.longestStreak.from)} по {dayLabel(s.longestStreak.to)}</div>
        {#if s.longestSilence && s.longestSilence.hours >= 24}
          <div class="b out">Самая долгая пауза: {duration(s.longestSilence.hours * 3600)}</div>
        {/if}
      </div>
    {:else if def.key === 'words'}
      <p class="kicker">Слова {s.period === 'all' ? 'переписки' : 'года'}</p>
      <div class="cloud">
        {#each s.topWords.slice(0, 9) as [w, c], i}
          <span class="chip" style:font-size="{wordSize(i)}px" style:transform="rotate({[-3, 2, -1, 3, -2, 1, -3, 2, 0][i]}deg)">
            {w}<small>{num(c)}</small>
          </span>
        {/each}
      </div>
      {#if sigs.length}
        <p class="sub-k">У каждого своё словечко</p>
        <div class="times">
          {#each sigs as p}
            <div class="time-row"><span>{p.name}</span><b>«{p.signatureWord}»</b></div>
          {/each}
        </div>
      {/if}
    {:else if def.key === 'emoji'}
      <p class="kicker">Эмодзи {s.period === 'all' ? 'переписки' : 'года'}</p>
      {#if s.topEmoji.length}
        <div class="emoji-big">{s.topEmoji[0][0]}</div>
        <p class="label">{count(s.topEmoji[0][1], 'раз', 'раза', 'раз')} в сообщениях</p>
        <div class="emoji-row">
          {#each s.topEmoji.slice(1, 6) as [e, c]}<span>{e}<small>{num(c)}</small></span>{/each}
        </div>
      {/if}
      <div class="bubbles">
        {#if s.topStickers.length}
          <div class="b in">Любимый стикер: {s.topStickers[0][0]}, {count(s.topStickers[0][1], 'раз', 'раза', 'раз')}. Всего {count(s.totals.stickers, 'стикер', 'стикера', 'стикеров')}</div>
        {/if}
        {#if s.topReactions.length}
          <div class="b out">Реакции: {s.topReactions.slice(0, 4).map(([e, c]) => `${e} ${num(c)}`).join('  ')}</div>
        {/if}
      </div>
    {:else if def.key === 'voice'}
      <p class="kicker">Голосом</p>
      {#if s.totals.voiceCount}
        <div class="huge mid">{duration(s.totals.voiceSeconds)}</div>
        <p class="label">голосовых, это {count(s.totals.voiceCount, 'сообщение', 'сообщения', 'сообщений')}</p>
      {/if}
      <div class="bubbles">
        {#if s.totals.voiceCount && s.people.length > 1}
          <div class="b in">Чаще всех записывает: {byVoice.name}, {duration(byVoice.voiceSeconds)}</div>
        {/if}
        {#if s.totals.roundCount}
          <div class="b in">{count(s.totals.roundCount, 'кружочек', 'кружочка', 'кружочков')}</div>
        {/if}
        {#if s.totals.calls}
          <div class="b out">{count(s.totals.calls, 'звонок', 'звонка', 'звонков')}, {duration(s.totals.callSeconds)} на связи</div>
        {/if}
      </div>
    {:else if def.key === 'laughs'}
      <p class="kicker">Кто кого смешит</p>
      <h2 class="name-big" use:fit={{ max: 52, min: 22, key: byFunny[0].name }}>{byFunny[0].name}</h2>
      <p class="label">смешит чаще: после сообщений {count(byFunny[0].laughsCaused, 'раз', 'раза', 'раз')} звучало «ахах»</p>
      <div class="bubbles">
        {#each byFunny.slice(1, s.isGroup ? 3 : 2) as p}
          <div class="b in">{p.name}: {count(p.laughsCaused, 'раз', 'раза', 'раз')}</div>
        {/each}
        <div class="b out">А смеётся больше всех: {byLaughs.name}, {count(byLaughs.laughs, 'раз', 'раза', 'раз')}</div>
      </div>
    {:else if def.key === 'tender'}
      <p class="kicker">Нежности</p>
      <div class="huge" use:fit={{ max: 112, min: 40, key: tenderTop.n }}>{num(tenderTop.n)}</div>
      <p class="label">{plural(tenderTop.n, 'раз', 'раза', 'раз')} {tenderTop.label}</p>
      <table class="tender">
        <thead><tr><th></th><th>{a.name}</th><th>{b.name}</th></tr></thead>
        <tbody>
          <tr><td>люблю</td><td>{num(a.love)}</td><td>{num(b.love)}</td></tr>
          <tr><td>спасибо</td><td>{num(a.thanks)}</td><td>{num(b.thanks)}</td></tr>
          <tr><td>прости</td><td>{num(a.sorry)}</td><td>{num(b.sorry)}</td></tr>
        </tbody>
      </table>
    {:else if def.key === 'nominations1' || def.key === 'nominations2'}
      <p class="kicker">Номинации {s.period === 'all' ? 'чата' : 'года'}</p>
      <div class="noms">
        {#each noms as n}
          <div class="nom">
            <span class="nom-t">{n.title}</span>
            <b class="nom-n">{nameOf(n.person)}</b>
            <span class="nom-v">{n.value}</span>
          </div>
        {/each}
      </div>
    {:else if def.key === 'first' && s.firstMessage}
      <p class="kicker">{s.period === 'all' ? 'С чего всё началось' : `С чего начался ${s.period}`}</p>
      <div class="bubbles first">
        <div class="b in quote">
          <span class="who">{nameOf(s.firstMessage.author)}</span>
          {s.firstMessage.text}
          <span class="meta">{tsLabel(s.firstMessage.t)}</span>
        </div>
        {#if s.longestMessage && s.longestMessage.words >= 15}
          <p class="sub-k">Самое длинное сообщение</p>
          <div class="b out quote">
            <span class="who">{nameOf(s.longestMessage.author)}, {count(s.longestMessage.words, 'слово', 'слова', 'слов')}</span>
            {s.longestMessage.preview}
            <span class="meta">{tsLabel(s.longestMessage.t)}</span>
          </div>
        {:else if s.lastMessage && s.lastMessage.t !== s.firstMessage.t}
          <p class="sub-k">{s.period === 'all' || s.period === new Date().getFullYear() ? 'А последнее на сегодня' : 'А закончился он так'}</p>
          <div class="b out quote">
            <span class="who">{nameOf(s.lastMessage.author)}</span>
            {s.lastMessage.text}
            <span class="meta">{tsLabel(s.lastMessage.t)}</span>
          </div>
        {/if}
      </div>
    {:else if def.key === 'summary'}
      <p class="kicker">Итоги {year === 'всё время' ? 'за всё время' : year}</p>
      <h2 class="title small" use:fit={{ max: 34, min: 18, key: title }}>{title}</h2>
      <dl class="sum">
        <div><dt>сообщений</dt><dd>{num(s.totals.messages)}</dd></div>
        <div><dt>слов</dt><dd>{num(s.totals.words)}</dd></div>
        {#if s.longestStreak}<div><dt>дней подряд</dt><dd>{s.longestStreak.days}</dd></div>{/if}
        <div><dt>пик активности</dt><dd>{String(s.peakHour).padStart(2, '0')}:00</dd></div>
        {#if s.people.length > 1}<div><dt>первым пишет</dt><dd class="txt" use:fit={{ max: 19, min: 12, key: byStarts[0].name }}>{byStarts[0].name}</dd></div>{/if}
        {#if s.topEmoji.length}<div><dt>эмодзи</dt><dd>{s.topEmoji[0][0]}</dd></div>{/if}
        {#if s.totals.voiceCount}<div><dt>голосовых</dt><dd class="txt">{duration(s.totals.voiceSeconds)}</dd></div>{/if}
        {#if s.topWords.length}<div><dt>слово</dt><dd class="txt" use:fit={{ max: 19, min: 12, key: s.topWords[0][0] }}>{s.topWords[0][0]}</dd></div>{/if}
      </dl>
      <div class="bubbles">
        <div class="b in">{s.period === 'all' ? 'Вот это история' : `Это был хороший ${s.period}`}</div>
        <div class="b out">{s.period === 'all' ? 'и она продолжается' : 'давай ещё'}</div>
      </div>
    {/if}
  </div>
  <div class="foot">
    <span>{s.isGroup ? s.chatName : title}, {year}</span>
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
