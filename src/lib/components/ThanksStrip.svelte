<script lang="ts">
  import { Heart } from '@lucide/svelte';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import type { Locale } from '../types/locale.ts';
  let { l, names }: { l: Locale; names: string[] } = $props();
  let room = $state(0);
  let width = $state(0);
  let moving = $derived(room > 0 && width > room);
</script>

{#snippet row(copy: boolean)}
  <div class="ribbon" class:copy aria-hidden="true">
    {#each names as name (name)}
      <bdi>{name}</bdi>
    {/each}
  </div>
{/snippet}
<div class="wrap gratitude" class:moving>
  <a href={route(l, '/thanks/')} aria-label={ui(l, 'thanks')}>
    <Heart size={15} aria-hidden="true" /><span class="label">
      {ui(l, 'thanks')}
    </span>
    <div class="window" bind:clientWidth={room}>
      <div class="track" style:animation-duration={width / 34 + 's'}>
        <div class="measure" bind:offsetWidth={width}>{@render row(false)}</div>
        {#if moving}{@render row(true)}{/if}
      </div>
    </div>
  </a>
</div>

<style>
  .gratitude,
  a,
  .ribbon,
  .track {
    display: flex;
    align-items: center;
  }
  .gratitude {
    height: 36px;
    color: var(--lav);
    gap: 4px;
  }
  a {
    min-width: 0;
    flex: 1;
    gap: 10px;
    height: 100%;
  }
  .label {
    font: 600 1.08rem var(--serif);
  }
  .window {
    overflow: hidden;
    min-width: 0;
    flex: 1;
    mask-image: linear-gradient(
      90deg,
      transparent,
      #000 14px,
      #000 calc(100% - 14px),
      transparent
    );
  }
  .track {
    width: max-content;
    margin: auto;
  }
  .ribbon,
  .measure {
    flex: none;
  }
  .ribbon {
    white-space: nowrap;
    color: #e2d8ed;
    font-size: 0.94rem;
  }
  bdi {
    padding: 0 17px;
    position: relative;
  }
  bdi::before {
    content: '';
    position: absolute;
    left: -2px;
    top: calc(50% - 2px);
    width: 4px;
    height: 4px;
    transform: rotate(45deg);
    background: var(--lav);
  }
  .measure bdi:first-child:before {
    display: none;
  }
  .moving .track {
    animation: drift linear infinite;
  }
  .moving .measure bdi:first-child:before {
    display: block;
  }
  @keyframes drift {
    to {
      transform: translateX(-50%);
    }
  }
  @media (max-width: 640px) {
    .label {
      display: none;
    }
    .gratitude {
      height: 32px;
    }
    a {
      gap: 2px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .moving .track {
      animation: none;
    }
    .copy {
      display: none;
    }
    .window {
      overflow-x: auto;
      scrollbar-width: thin;
    }
  }
</style>
