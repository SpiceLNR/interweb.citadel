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
    <a href={route(l, d.path)} class="window">
      <svg viewBox="0 0 64 76" fill="none" aria-hidden="true">
        <!-- A single pointed lancet, with a foil at its apex and leaded side panes. -->
        <path
          d="M5 70V39Q5 21 32 4Q59 21 59 39V70Z"
          fill="#18151e"
          stroke="#9c91a7"
        />
        <path
          d="M9 66V39Q9 24 32 9Q55 24 55 39V66Z"
          fill="#30233b"
          stroke="#67556f"
        />
        <path
          d="M10 39 21 30 32 12 43 30 54 39 46 51 53 65H11L18 51Z"
          fill="#4b3359"
        />
        <path
          d="M10 38 21 30 32 12 43 30 54 38M10 65l11-11m33 11L43 54M12 64h40"
          stroke="#94819e"
          stroke-width=".8"
        />
        <path d="m32 13 3 5-3 5-3-5Z" fill="#d6c0e9" />
        <g
          stroke="#e1d6ec"
          stroke-width="1.65"
          stroke-linejoin="miter"
          stroke-linecap="square"
        >
          {#if d.id === 'development'}
            <path d="m25 35-8 8 8 8m14-16 8 8-8 8m-4-21-6 25" />
            <path d="m29 57 3 3 3-3" stroke="#ab85c6" />
          {:else if d.id === 'workshop'}
            <path
              d="m17 45 9 1 4-4h15v5l-8 5-1 5 5 2H23l5-3-2-5Z"
              fill="#9e89ae"
              stroke="#d6c8e0"
            />
            <path d="m33 28 9 5-3 5-10-6Zm-2 5-7 9" />
          {:else if d.id === 'media'}
            <path
              d="M21 32v10q0 11 11 11t11-11V32m-18-2v12q0 7 7 7t7-7V30M32 53v7m-5 0h10"
            />
            <path d="M16 37v7m32-7v7" stroke="#b398c6" />
          {:else if d.id === 'creative'}
            <path
              d="M19 57q4-24 25-29 0 17-16 26l-9 3Zm0 0 21-24m-9 11 1-7m1 5 7-1"
            />
            <path d="M18 60h24" stroke="#b398c6" />
          {:else}
            <path d="m32 30 10 14-10 14-10-14Z" />
          {/if}
        </g>
        <path d="M3 70h58m-55 3h52" stroke="#a298ab" stroke-width="1" />
      </svg>
      <span>{d.title}</span>
    </a>
  {/each}
</nav>

<style>
  .windows {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin-top: 9px;
    padding: 7px;
    gap: 1px;
    background: linear-gradient(115deg, #312b39, #17151d 45%, #322b3c);
  }
  .window {
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 3px;
    padding: 9px 4px 10px;
    text-align: center;
    color: #e5dfea;
    font: 500 clamp(1.1rem, 1.6vw, 1.35rem)/1.15 var(--serif);
    background: radial-gradient(
      ellipse at 50% 33%,
      #35293d 0%,
      #211c28 43%,
      #16141b 82%
    );
  }
  .window svg {
    width: 52px;
    height: auto;
    flex: none;
    filter: drop-shadow(0 1px 4px #060309);
  }
  .window:hover,
  .window:focus-visible {
    color: #f0defa;
    background: radial-gradient(
      ellipse at 50% 33%,
      #50395f,
      #27202e 60%,
      #1b1622
    );
  }
  .window:focus-visible {
    outline: 2px solid var(--lav);
    outline-offset: -3px;
    z-index: 1;
  }
  @media (max-width: 570px) {
    .windows {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .window {
      flex-direction: row;
      justify-content: flex-start;
      gap: 8px;
      padding: 7px 8px;
      text-align: start;
      font-size: 1.12rem;
    }
    .window svg {
      width: 38px;
    }
  }
  @media (max-width: 370px) {
    .window {
      gap: 5px;
      padding-inline: 4px;
      font-size: 1rem;
    }
    .window svg {
      width: 32px;
    }
  }
</style>
