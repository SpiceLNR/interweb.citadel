<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Locale } from '../types/locale.ts';
  import { ui } from '../i18n/ui.ts';
  let {
    l,
    links,
    children,
  }: { l: Locale; links: Record<string, string>; children: Snippet } = $props();
  let selected = $state('');
  const brands = [
    {
      name: 'Patreon',
      path: 'M22.957 7.21c-.004-3.064-2.391-5.576-5.191-6.482-3.478-1.125-8.064-.962-11.384.604C2.357 3.231 1.093 7.391 1.046 11.54c-.039 3.411.302 12.396 5.369 12.46 3.765.047 4.326-4.804 6.068-7.141 1.24-1.662 2.836-2.132 4.801-2.618 3.376-.836 5.678-3.501 5.673-7.031Z',
    },
    {
      name: 'Boosty',
      path: 'M2.661 14.337 6.801 0h6.362L11.88 4.444l-.038.077-3.378 11.733h3.15c-1.321 3.289-2.35 5.867-3.086 7.733-5.816-.063-7.442-4.228-6.02-9.155M8.554 24l7.67-11.035h-3.25l2.83-7.073c4.852.508 7.137 4.33 5.791 8.952C20.16 19.81 14.344 24 8.68 24h-.127z',
    },
    {
      name: 'YouTube',
      path: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
    },
    {
      name: 'Telegram',
      path: 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
    },
    {
      name: 'Twitch',
      path: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
    },
    {
      name: 'DonationAlerts',
      // Vector interpretation of the supplied DonationAlerts mark, in the medallion's silver.
      viewBox: '8 14 176 204',
      fillRule: 'evenodd' as const,
      path: 'M33 17H140Q144 17 148 22L179 59Q182 62 182 68L177 128Q177 133 173 137L131 178H79L37 216L40 179H22Q10 179 11 168L24 28Q25 17 33 17ZM58 47Q51 47 50 54L44 140Q43 148 51 148H115Q119 148 122 145L145 121Q149 117 149 112L151 81Q151 77 147 73L124 50Q121 47 116 47ZM91 67H103Q106 67 106 71L103 106Q103 110 99 110H89Q86 110 86 106L88 71Q88 67 91 67ZM88 116H99Q102 116 102 119L101 130Q101 134 97 134H87Q83 134 83 130L84 119Q84 116 88 116Z',
    },
    {
      name: 'donate.stream',
      key: 'donate-stream',
      // Three-dot mark inspired by the service name; not an official logo.
      path: 'M4 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6zm8 0a3 3 0 1 0 0 6 3 3 0 1 0 0-6zm8 0a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
    },
  ];
</script>

<div class="rose-mount">
  {@render children()}
  <div class="arc" role="group" aria-label={ui(l, 'official_channels')}>
    <svg class="rail" viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path
        class="wide-rail"
        d="M1.704 62.941 A50 50 0 0 0 98.296 62.941"
        stroke="#92869d"
        vector-effect="non-scaling-stroke"
      />
      <path
        class="narrow-rail"
        d="M3.806 69.134 A50 50 0 0 0 96.194 69.134"
        stroke="#92869d"
        vector-effect="non-scaling-stroke"
      />
    </svg>

    {#each brands as brand, i}
      {@const url = links[brand.key ?? brand.name.toLowerCase()]}
      <div class="socket" style:--position={3 - i}>
        {#snippet glyph()}<svg
            viewBox={brand.viewBox ?? '0 0 24 24'}
            aria-hidden="true"
          >
            <path
              d={brand.path}
              fill="currentColor"
              fill-rule={brand.fillRule ?? 'nonzero'}
            />
          </svg>{/snippet}
        {#if url}<a
            class="disc"
            href={url}
            aria-label={brand.name}
            title={brand.name}
          >
            {@render glyph()}
          </a>
        {:else}<button
            type="button"
            class="disc"
            aria-label={brand.name + ' · ' + ui(l, 'channel_pending')}
            title={brand.name}
            onclick={() => (selected = brand.name)}
          >
            {@render glyph()}
          </button>{/if}
      </div>
    {/each}
  </div>
  <span class="notice" role="status">
    {selected ? selected + ' · ' + ui(l, 'channel_pending') : ''}
  </span>
</div>

<style>
  .rose-mount {
    --diameter: clamp(200px, 21vw, 315px);
    /* Preserve the 10px clearance around the rose frame at every size. */
    --disc-size: 44px;
    --step: 25deg;
    --disc-radius: calc(var(--disc-size) / 2);
    --gap: calc(9px + 10px + var(--disc-radius));
    position: relative;
    width: var(--diameter);
    padding-bottom: calc(var(--gap) + var(--disc-radius));
  }
  .arc {
    position: absolute;
    top: calc(-1 * var(--gap));
    left: calc(-1 * var(--gap));
    width: calc(100% + 2 * var(--gap));
    aspect-ratio: 1;
    pointer-events: none;
  }
  .rail {
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .narrow-rail {
    display: none;
  }
  .socket {
    --angle: calc(var(--position) * var(--step));
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0;
    height: 50%;
    transform-origin: top;
    transform: rotate(var(--angle));
  }
  .disc {
    position: absolute;
    bottom: calc(-1 * var(--disc-radius));
    left: calc(-1 * var(--disc-radius));
    width: var(--disc-size);
    height: var(--disc-size);
    display: grid;
    place-items: center;
    pointer-events: auto;
    transform: rotate(calc(-1 * var(--angle)));
    border-radius: 50%;
    color: #ded5e6;
    background: radial-gradient(
      circle at 36% 25%,
      #44394e,
      #201b27 64%,
      #17141e
    );
    border: 1px solid #998ca2;
    box-shadow:
      inset 0 0 0 3px #17141d,
      inset 0 0 0 4px #675b70;
  }
  .disc svg {
    width: 20px;
    height: 20px;
  }
  .disc:hover,
  .disc:focus-visible {
    color: white;
    border-color: #d9bcf0;
    box-shadow:
      inset 0 0 0 3px #302336,
      0 0 12px #ab72cc66;
  }
  .notice {
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    white-space: nowrap;
    font-size: 0.8rem;
    color: var(--lav);
  }
  @media (min-width: 641px) and (max-width: 1000px) {
    .rose-mount {
      --diameter: clamp(260px, 37vw, 320px);
    }
  }
  @media (max-width: 640px) {
    .rose-mount {
      --diameter: min(56vw, 230px);
      --disc-size: clamp(38px, 11.875vw, 44px);
      --step: 22.5deg;
    }
    .wide-rail {
      display: none;
    }
    .narrow-rail {
      display: block;
    }
  }
</style>
