<script lang="ts">
  import type { Card } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  let { directions, l }: { directions: Card[]; l: Locale } = $props();
</script>

<nav
  id="directions"
  class="windows plate-frame"
  aria-label={ui(l, 'directions')}
>
  {#each directions as d (d.id)}
    <a href={route(l, d.path)} class={'window ' + d.direction}>
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={'glass-' + d.id} cx="37%" cy="26%" r="77%">
            <stop stop-color="var(--accent)" offset="0" />
            <stop stop-color="var(--glass)" offset=".56" />
            <stop stop-color="#15131b" offset="1" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="30.5" fill="#19171f" stroke="#aba5b2" />
        <circle
          cx="32"
          cy="32"
          r="27.6"
          fill={'url(#glass-' + d.id + ')'}
          stroke="var(--accent)"
        />
        <path
          d="M32 5 44 10 54 20 59 32 54 44 44 54 32 59 20 54 10 44 5 32 10 20 20 10Z"
          stroke="var(--accent)"
          stroke-opacity=".7"
        />
        <circle
          cx="32"
          cy="32"
          r="21"
          stroke="var(--accent)"
          stroke-opacity=".55"
          fill="#100d17"
          fill-opacity=".36"
        />
        <path
          d="m32 5 2.4 3-2.4 2.8-2.4-2.8Zm0 48 2.4 3-2.4 2.8-2.4-2.8Z"
          fill="var(--accent)"
        />
        <g
          transform="translate(0,-12)"
          stroke="#f4eff5"
          stroke-width="1.65"
          stroke-linejoin="miter"
          stroke-linecap="square"
        >
          {#if d.id === 'development'}
            <path d="m25 35-8 8 8 8m14-16 8 8-8 8m-4-21-6 25" />
            <path d="m29 57 3 3 3-3" stroke="var(--accent)" />
          {:else if d.id === 'workshop'}
            <path
              d="m17 45 9 1 4-4h15v5l-8 5-1 5 5 2H23l5-3-2-5Z"
              fill="var(--accent)"
              stroke="#f4eff5"
            />
            <path d="m33 28 9 5-3 5-10-6Zm-2 5-7 9" />
          {:else if d.id === 'media'}
            <path
              d="M21 32v10q0 11 11 11t11-11V32m-18-2v12q0 7 7 7t7-7V30M32 53v7m-5 0h10"
            />
            <path d="M16 37v7m32-7v7" stroke="var(--accent)" />
          {:else if d.id === 'creative'}
            <path
              d="M19 57q4-24 25-29 0 17-16 26l-9 3Zm0 0 21-24m-9 11 1-7m1 5 7-1"
            />
            <path d="M18 60h24" stroke="var(--accent)" />
          {:else}
            <path d="m32 30 10 14-10 14-10-14Z" />
          {/if}
        </g>
      </svg>
      <span>{d.title}</span>
    </a>
  {/each}
</nav>

<style>
  .windows {
    width: min(100%, 56rem);
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin-top: 22px;
    padding: 3px;
    background: linear-gradient(110deg, #302838, #15131c 50%, #302838);
  }
  .window {
    --glass: color-mix(in srgb, var(--accent, #b49ae7) 50%, #100d17);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    min-height: 91px;
    padding: 6px 8px;
    text-align: center;
    color: #e5dfea;
    font: 500 clamp(0.78rem, 1.9vw, 1.3rem)/1.15 var(--serif);
    background: radial-gradient(
      ellipse at 50% 35%,
      color-mix(in srgb, var(--accent) 17%, #17131d),
      #1c1823 64%,
      #15131b
    );
  }
  .window + .window {
    border-inline-start: 1px solid var(--fillet);
  }
  .window svg {
    width: 49px;
    height: auto;
    flex: none;
    filter: drop-shadow(0 1px 4px #060309);
  }
  .window:hover,
  .window:focus-visible {
    color: #f0defa;
    background: radial-gradient(
      ellipse at 50% 35%,
      color-mix(in srgb, var(--accent) 32%, #17131d),
      #282132 64%,
      #1b1622
    );
  }
  .window:focus-visible {
    outline: 2px solid var(--lav);
    outline-offset: -3px;
    z-index: 1;
  }
  @media (max-width: 520px) {
    .windows {
      margin-top: 16px;
    }
    .window {
      min-height: 61px;
      padding: 5px 1px 7px;
    }
    .window svg {
      width: 31px;
    }
  }
  @media (max-width: 360px) {
    .windows {
      /* Use 12px of the hero's 18px padding on either side. */
      width: calc(100% + 24px);
    }
  }
  @container viewport (max-width: 19.99rem) {
    .windows {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .window {
      min-height: 4.5rem;
      overflow-wrap: anywhere;
    }
    .window:nth-child(3) {
      border-inline-start: 0;
    }
    .window:nth-child(n + 3) {
      border-block-start: 1px solid var(--fillet);
    }
  }
</style>
