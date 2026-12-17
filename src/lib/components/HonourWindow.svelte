<script lang="ts">
  import { ui } from '../i18n/ui.ts';
  import type { Locale } from '../types/locale.ts';
  import type { HonourSnapshot } from '../schemas/support-ranking.ts';

  let {
    l,
    kind,
    ranking,
  }: { l: Locale; kind: 'patrons' | 'donors'; ranking: HonourSnapshot } =
    $props();
  const places = ['I', 'II', 'III', 'IV', 'V'];
  // Private-preview examples only. Normal production builds contain no examples.
  const demoLists =
    import.meta.env.VITE_DEMO_HONOURS === 'true'
      ? {
          patrons: [
            { displayName: 'VesperKnight', amountMinor: 2485000 },
            { displayName: 'MothArchivist', amountMinor: 1320000 },
            { displayName: 'Nocturnal_Widow', amountMinor: 875000 },
            { displayName: 'VelvetHex', amountMinor: 450000 },
            { displayName: 'SilentRook', amountMinor: 180000 },
          ],
          donors: [
            { displayName: 'ObsidianRaven', amountMinor: 1950000 },
            { displayName: 'NightWeaver', amountMinor: 1125000 },
            { displayName: 'LunarEcho', amountMinor: 725000 },
            { displayName: 'PixelWitch', amountMinor: 350000 },
            { displayName: 'AshenMoon', amountMinor: 125000 },
          ],
        }
      : null;
  const entries = $derived(demoLists ? demoLists[kind] : ranking.entries);
  const money = $derived(
    new Intl.NumberFormat(
      l === 'ru' ? 'ru-RU' : l === 'uk' ? 'uk-UA' : 'en-US',
      {
        style: 'currency',
        currency: 'RUB',
        currencyDisplay: 'narrowSymbol',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      },
    ),
  );
  let heading = $derived(
    ui(l, kind === 'patrons' ? 'honour_patrons' : 'honour_donors'),
  );
  let sources = $derived(
    kind === 'patrons' ? 'Boosty · Patreon' : 'DonationAlerts · Donate.Stream',
  );
</script>

<section
  class="honour"
  class:donors={kind === 'donors'}
  aria-labelledby={'honour-' + kind}
  data-demo-honours={demoLists ? 'true' : undefined}
>
  <svg
    class="glass"
    viewBox="0 0 236 470"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={'silver-' + kind} x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#bfb3cc" />
        <stop offset=".43" stop-color="#4b4058" />
        <stop offset=".67" stop-color="#9482a3" />
        <stop offset="1" stop-color="#42384c" />
      </linearGradient>
      <radialGradient id={'pane-' + kind} cx=".5" cy=".24" r=".8">
        <stop stop-color="#493454" stop-opacity=".85" />
        <stop offset=".62" stop-color="#201827" />
        <stop offset="1" stop-color="#100e17" />
      </radialGradient>
      <clipPath id={'arch-' + kind}>
        <path d="M10 460V111Q10 53 118 8Q226 53 226 111V460Z" />
      </clipPath>
    </defs>
    <g clip-path={'url(#arch-' + kind + ')'}>
      <path d="M0 0H236V470H0Z" fill={'url(#pane-' + kind + ')'} />
      <!-- Quiet, original angular panes — the central rose stays brightest. -->
      <g stroke="#211925" stroke-width="2" stroke-linejoin="round">
        <path
          d="M118 8 78 60 118 77 158 60Z"
          fill="#76528a"
          fill-opacity=".57"
        />
        <path d="M118 8 10 72 44 100 78 60Z" fill="#2c233e" />
        <path d="M118 8 226 72 192 100 158 60Z" fill="#2c233e" />
        <path
          d="M10 72 44 100 10 153Z M226 72 192 100 226 153Z"
          fill="#4b365d"
        />
        <path
          d="M44 100 78 60 118 77 76 128Z M192 100 158 60 118 77 160 128Z"
          fill="#3c2e4d"
          fill-opacity=".85"
        />
        <path
          d="M10 153 34 132V470H10Z M226 153 202 132V470H226Z"
          fill="#46334f"
          fill-opacity=".49"
        />
      </g>
      <g fill="none" stroke="#d8badf" stroke-opacity=".16" stroke-width="0.75">
        <path
          d="M118 19 84 61 118 71 152 61Z M26 102 42 91 77 57 M210 102 194 91 159 57 M22 170 28 157V470 M214 170 208 157V470"
        />
      </g>
      <g stroke="#a294af" stroke-opacity=".34" stroke-width="1" fill="none">
        <path
          d="M118 8 118 77M78 60 44 100 34 132V470M158 60 192 100 202 132V470M10 153 34 132M226 153 202 132"
        />
        <path d="M17 218 34 232M219 218 202 232" />
      </g>
    </g>
    <path
      d="M10 460V111Q10 53 118 8Q226 53 226 111V460"
      fill="none"
      stroke="#0c0a11"
      stroke-width="8"
    />
    <path
      d="M10 460V111Q10 53 118 8Q226 53 226 111V460"
      fill="none"
      stroke={'url(#silver-' + kind + ')'}
      stroke-width="2"
    />
    <path
      d="M15 455V112Q15 57 118 14Q221 57 221 112V455"
      fill="none"
      stroke="#83738d"
      stroke-opacity=".65"
    />
    <path
      d="M21 449V113Q21 62 118 21Q215 62 215 113V449"
      fill="none"
      stroke="#362c42"
    />
  </svg>

  <!-- Continue only the dissolving lower panes. The arch and ranking retain
       their approved dimensions; the section medallions paint above the tail. -->
  <svg
    class="glass-tail"
    viewBox="0 0 236 100"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path d="M10 0H226V100H10Z" fill="#201827" />
    <path
      d="M10 0H34V100H10Z M202 0H226V100H202Z"
      fill="#46334f"
      fill-opacity=".49"
    />
    <path d="M10 0V100M226 0V100" stroke="#0c0a11" stroke-width="8" />
    <path d="M10 0V100M226 0V100" stroke="#83738d" stroke-width="2" />
    <path d="M15 0V100M221 0V100" stroke="#83738d" stroke-opacity=".65" />
    <path d="M21 0V100M215 0V100" stroke="#362c42" />
    <path
      d="M28 0V100M208 0V100"
      stroke="#d8badf"
      stroke-opacity=".16"
      stroke-width=".75"
    />
    <path d="M34 0V100M202 0V100" stroke="#a294af" stroke-opacity=".34" />
  </svg>

  <div class="crest" aria-hidden="true">
    <svg viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="21" stroke="#9582a8" stroke-width="1" />
      <circle cx="24" cy="24" r="17.5" stroke="#675675" stroke-width=".65" />
      {#if kind === 'patrons'}
        <path
          d="M12 17 18 22 24 13 30 22 36 17 32 30H16ZM17 34H31"
          stroke="#e0c7ee"
          stroke-width="1.4"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
        <path d="m24 25 2 2-2 2-2-2Z" fill="#ceb4e2" />
      {:else}
        <path
          d="M24 12 35 20 24 36 13 20ZM13 20H35M18 20 24 36 30 20 24 12Z"
          stroke="#e0c7ee"
          stroke-width="1.3"
          stroke-linejoin="round"
        />
      {/if}
    </svg>
  </div>
  <h2 id={'honour-' + kind}>{heading}</h2>
  <p class="sources">{sources}</p>
  <p
    class="period"
    title={!demoLists && ranking.rateDate
      ? ui(l, 'honour_fx_date') + ' ' + ranking.rateDate
      : undefined}
  >
    {ui(
      l,
      !demoLists && ranking.coverage === 'partial'
        ? 'honour_partial'
        : 'honour_all_time',
    )}
  </p>
  <ol
    class="ranks"
    aria-label={heading}
    aria-hidden={entries.length === 0 ? 'true' : undefined}
  >
    {#each places as place, i (place)}
      {@const item = entries[i]}
      {#if item}
        <li class="occupied">
          <span class="numeral" aria-hidden="true">{place}</span>
          <span class="rank-entry">
            <span class="name">{item.displayName}</span>
            <span class="amount">{money.format(item.amountMinor / 100)}</span>
          </span>
        </li>
      {:else}
        <li class="vacant" aria-hidden="true">
          <span class="numeral">{place}</span>
          <span class="rank-entry">
            <span class="name">—</span><span class="amount">—</span>
          </span>
        </li>
      {/if}
    {/each}
  </ol>
  {#if !demoLists && entries.length > 0 && ranking.asOf}
    <time class="empty-note" datetime={ranking.asOf}>
      {ui(l, 'honour_updated')}
      {ranking.asOf}
    </time>
  {/if}
</section>

<style>
  .honour {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    align-self: stretch;
    width: min(100%, 15rem);
    min-width: 0;
    min-height: 28.3rem;
    padding: 1.9rem 1.35rem 1.65rem;
    text-align: center;
  }
  .glass {
    position: absolute;
    inset: 0;
    z-index: -1;
    width: 100%;
    height: 100%;
    pointer-events: none;
    mask-image: linear-gradient(
      to bottom,
      #000 0%,
      #000 62%,
      #000b 77%,
      #0003 92%,
      transparent 100%
    );
    filter: drop-shadow(0 5px 9px #05040972);
  }
  .glass-tail {
    display: none;
    position: absolute;
    inset-inline: 0;
    top: 62%;
    width: 100%;
    z-index: -2;
    pointer-events: none;
  }
  .crest {
    flex: none;
    display: grid;
    place-items: center;
    width: 2.7rem;
    height: 2.7rem;
    margin-bottom: 0.18rem;
    border-radius: 50%;
    background: radial-gradient(
      circle at 42% 25%,
      #594264,
      #211829 63%,
      #100d17
    );
    box-shadow: 0 0 10px #ad7ac42b;
  }
  .crest svg {
    width: 100%;
    height: 100%;
  }
  h2 {
    color: #e4d9ef;
    font: 500 clamp(1.35rem, 2vw, 1.75rem)/1.05 var(--serif);
    overflow-wrap: anywhere;
  }
  .honour .sources {
    color: #d0c3dc;
    margin: 0.21rem auto 0;
    font-size: 0.76rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .honour .period {
    margin: 0.25rem auto 0.35rem;
    color: #bfb0cc;
    font-size: 0.7rem;
    line-height: 1.2;
    text-transform: uppercase;
    letter-spacing: 0.075em;
  }
  .ranks {
    list-style: none;
    margin: 0.1rem 0 0;
    padding: 0;
    width: 100%;
    text-align: start;
  }
  .ranks li {
    display: grid;
    grid-template-columns: 1.6rem minmax(0, 1fr);
    align-items: center;
    min-height: 3.05rem;
    gap: 0.3rem;
    padding: 0.38rem 0.24rem;
    border-bottom: 1px solid #9784a744;
    background: linear-gradient(
      90deg,
      #ab84cf13,
      #120f1b90 35%,
      #130f1d72 80%,
      transparent
    );
  }
  .ranks li:first-child {
    border-top: 1px solid #b99acd70;
    background: linear-gradient(90deg, #c99af028, #24192c9e 48%, #17101d77);
  }
  .ranks li:nth-child(4) {
    background: linear-gradient(90deg, #ab84cf0e, #120f1b55 40%, transparent);
    border-color: #9784a730;
  }
  .ranks li:last-child {
    position: relative;
    isolation: isolate;
    background: none;
    border-color: transparent;
  }
  .ranks li:last-child::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(90deg, #ab84cf08, #120f1b24 45%, transparent);
    mask-image: linear-gradient(#000 45%, transparent);
    pointer-events: none;
  }
  .rank-entry {
    display: flex;
    flex-direction: column;
    gap: 0.12rem;
    min-width: 0;
  }
  .amount {
    font-size: 0.78rem;
    line-height: 1.2;
    color: #ceb9df;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
  .numeral {
    color: #c8b3da;
    text-align: center;
    font: 600 0.88rem/1.1 var(--serif);
  }
  .name {
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: 0.98rem;
    line-height: 1.2;
    color: #ede5f2;
  }
  .vacant .name {
    color: #b2a3bd;
  }
  .vacant .amount {
    color: #a899b4;
  }
  .honour .empty-note {
    margin: auto auto 0;
    padding-top: 0.5rem;
    font-size: 0.79rem;
    color: #d1c3dc;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  @container viewport (width > 62.5rem) {
    .glass-tail {
      display: block;
      /* 99px section strip + 28px hero inset + 1px border - 9px overlap. */
      height: calc(38% + 119px);
      mask-image: linear-gradient(
        to bottom,
        transparent 0%,
        #0004 15%,
        #0006 40%,
        #0005 62%,
        #0002 85%,
        transparent 100%
      );
    }
    .honour {
      align-self: flex-end;
      min-height: 27rem;
      padding-bottom: 1.35rem;
    }
    .ranks {
      order: 1;
      margin-top: auto;
    }
    .honour .empty-note {
      margin: 0.1rem auto 0.35rem;
      padding-top: 0;
      font-size: 0.7rem;
    }
  }
  @container viewport (max-width: 62.5rem) {
    /* The two movable shutters must fit into the rose's visual stage. */
    .honour {
      min-height: 0;
      padding: 1.05rem 1.05rem 0.7rem;
    }
    .crest {
      width: 2rem;
      height: 2rem;
      margin-bottom: 0.1rem;
    }
    .honour h2 {
      font-size: clamp(1.12rem, 3.2vw, 1.4rem);
    }
    .honour .sources {
      margin-top: 0.1rem;
      font-size: 0.7rem;
    }
    .honour .period {
      margin-block: 0.18rem 0.24rem;
      font-size: 0.64rem;
    }
    .glass {
      mask-image: linear-gradient(
        to bottom,
        #000 0%,
        #000 70%,
        #000b 84%,
        #0003 96%,
        transparent 100%
      );
    }
    .ranks {
      order: 1;
      margin-top: auto;
    }
    .ranks[aria-hidden='true'] {
      margin-top: 0.1rem;
    }
    .ranks li {
      min-height: 2.45rem;
      padding: 0.2rem 0.17rem;
    }
    .honour .empty-note {
      margin: 0.15rem auto 0.25rem;
      padding: 0;
      font-size: 0.68rem;
    }
  }
  @container viewport (max-width: 32.5rem) {
    .honour {
      padding: 0.92rem 0.48rem 0.65rem;
    }
    .crest {
      width: 1.65rem;
      height: 1.65rem;
    }
    .ranks li {
      min-height: 2.125rem;
      grid-template-columns: 0.95rem minmax(0, 1fr);
      gap: 0.18rem;
      padding: 0.09rem 0.08rem;
    }
    .rank-entry {
      gap: 0.08rem;
    }
    .honour .sources {
      font-size: 0.68rem;
      min-height: 2.7em;
      display: grid;
      place-items: center;
    }
    .honour .period {
      font-size: 0.62rem;
    }
    .name {
      font-size: 0.84rem;
      line-height: 1.12;
    }
    .amount {
      font-size: 0.75rem;
      line-height: 1.15;
    }
    .numeral {
      font-size: 0.72rem;
    }
  }
  @container viewport (width >= 24.375rem) and (width <= 32.5rem) {
    .honour .sources {
      min-height: 1.35em;
    }
  }
  @container viewport (max-width: 22.5rem) {
    .honour {
      padding-inline: 0.4rem;
    }
    .ranks li {
      grid-template-columns: 0.88rem minmax(0, 1fr);
      gap: 0.12rem;
      padding-inline: 0.04rem;
    }
    .name {
      letter-spacing: -0.02em;
    }
  }
</style>
