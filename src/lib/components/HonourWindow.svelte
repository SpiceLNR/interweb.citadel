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
  const entries = $derived(
    demoLists
      ? demoLists[kind]
      : ranking.entries.map((item) => ({
          displayName: item.displayName,
          amountMinor: null,
        })),
  );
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
          d="M10 153 34 132 34 442 10 460Z M226 153 202 132 202 442 226 460Z"
          fill="#46334f"
          fill-opacity=".49"
        />
        <path
          d="M10 460 34 442 118 460 202 442 226 460 226 470 10 470Z"
          fill="#292134"
        />
      </g>
      <g fill="none" stroke="#d8badf" stroke-opacity=".16" stroke-width="0.75">
        <path
          d="M118 19 84 61 118 71 152 61Z M26 102 42 91 77 57 M210 102 194 91 159 57 M22 170 28 157V440 M214 170 208 157V440"
        />
      </g>
      <g stroke="#a294af" stroke-opacity=".34" stroke-width="1" fill="none">
        <path
          d="M118 8 118 77M78 60 44 100 34 132V442M158 60 192 100 202 132V442M10 153 34 132M226 153 202 132"
        />
        <path d="M34 442 118 460 202 442" />
        <path d="M17 218 34 232M219 218 202 232" />
      </g>
    </g>
    <path
      d="M10 460V111Q10 53 118 8Q226 53 226 111V460Z"
      fill="none"
      stroke="#0c0a11"
      stroke-width="8"
    />
    <path
      d="M10 460V111Q10 53 118 8Q226 53 226 111V460Z"
      fill="none"
      stroke={'url(#silver-' + kind + ')'}
      stroke-width="2"
    />
    <path
      d="M15 455V112Q15 57 118 14Q221 57 221 112V455Z"
      fill="none"
      stroke="#83738d"
      stroke-opacity=".65"
    />
    <path
      d="M21 449V113Q21 62 118 21Q215 62 215 113V449Z"
      fill="none"
      stroke="#362c42"
    />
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
  <p class="period">{ui(l, 'honour_all_time')}</p>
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
            {#if item.amountMinor !== null}
              <span class="amount">{money.format(item.amountMinor / 100)}</span>
            {/if}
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
  {#if demoLists}
    <p class="empty-note demo-note" data-demo-honours="true">{ui(l, 'demo')}</p>
  {:else if entries.length === 0}
    <p class="empty-note">{ui(l, 'honour_empty')}</p>
  {:else if ranking.asOf}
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
  .ranks li:nth-child(5) {
    background: linear-gradient(90deg, #ab84cf08, #120f1b24 45%, transparent);
    border-color: #9784a716;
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
  .honour .demo-note {
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #bba6cd;
  }
  @media (max-width: 760px) {
    .honour {
      min-height: 27rem;
      padding: 1.9rem 0.76rem 1.5rem;
    }
    .ranks li {
      grid-template-columns: 1.1rem minmax(0, 1fr);
      gap: 0.1rem;
      min-height: 3rem;
    }
    .honour .sources {
      font-size: 0.76rem;
      min-height: 2.7em;
      display: grid;
      place-items: center;
    }
    .honour .period {
      font-size: 0.68rem;
    }
    .name {
      font-size: 0.84rem;
    }
  }
</style>
