<script lang="ts">
  import type { PageProps } from './$types';
  import { Heart } from '@lucide/svelte';
  import { ui } from '#lib/i18n/ui.ts';
  import { route } from '#lib/i18n/paths.ts';
  let { data }: PageProps = $props();
  let l = $derived(data.l);
</script>

<svelte:head><title>{ui(l, 'thanks')} · Interweb Citadel</title></svelte:head>
<div class="wrap page">
  <div class="crumb">
    <a href={route(l)}>{ui(l, 'citadel')}</a> /
    <a href={route(l, '/treasury/')}>{ui(l, 'treasury')}</a>
    / {ui(l, 'thanks')}
  </div>
  <div class="page-heading">
    <div class="eyebrow"><Heart size={16} aria-hidden="true" />Interweb</div>
    <h1>{ui(l, 'thanks')}</h1>
    <p>{ui(l, 'thanks_intro')}</p>
  </div>
  {#if data.supporters.length}
    <ul aria-label={ui(l, 'thanks')}>
      {#each data.supporters as name (name)}
        <li class="plate-frame"><bdi>{name}</bdi></li>
      {/each}
    </ul>
  {/if}
  <p class="note">{ui(l, 'thanks_note')}</p>
</div>

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
    gap: 14px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    place-items: center;
    text-align: center;
    min-height: 92px;
    padding: 22px 16px;
    font: 600 1.45rem/1.15 var(--serif);
    background:
      radial-gradient(ellipse at top, #74489b38, transparent 80%),
      var(--panel-surface);
  }
  li:before {
    content: '';
    position: absolute;
    top: 9px;
    left: calc(50% - 3px);
    width: 6px;
    height: 6px;
    background: var(--lav);
    transform: rotate(45deg);
    box-shadow: 0 0 10px #b879ed88;
  }
  bdi {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .note {
    color: var(--soft);
    margin-top: 24px;
  }
  @media (max-width: 540px) {
    ul {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    li {
      min-height: 76px;
      padding: 18px 10px 13px;
      font-size: 1.2rem;
    }
  }
</style>
