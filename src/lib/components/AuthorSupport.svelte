<script lang="ts">
  import { Pause, Play } from '@lucide/svelte';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import type { Locale } from '../types/locale.ts';
  import type { Card } from '../types/views.ts';

  let { authors, l }: { authors: Card[]; l: Locale } = $props();
  let paused = $state(false);
  let viewport = $state<HTMLDivElement>();
  let group = $state<HTMLUListElement>();
  let groupWidth = $state(0);
  let overflow = $state(false);
  const samples = ['Aster', 'Mira', 'Rowan', 'Vesper', 'Nova', 'Ash'];
  const demoNames = $derived(
    import.meta.env.VITE_DEMO_AUTHORS === 'true'
      ? samples.slice(0, Math.max(0, 7 - authors.length))
      : [],
  );
  $effect(() => {
    if (!viewport || !group) return;
    const observer = new ResizeObserver(() => {
      if (!viewport || !group) return;
      groupWidth = group.offsetWidth;
      overflow = groupWidth > viewport.clientWidth + 1;
    });
    observer.observe(viewport);
    observer.observe(group);
    return () => observer.disconnect();
  });
</script>

{#snippet cards(copy: boolean)}
  {#each authors as author (author.id)}
    <li class="author-card">
      <div class="author-identity">
        {#if author.avatar}<img
            class="avatar"
            src={author.avatar}
            width="31"
            height="31"
            alt=""
          />{/if}
        <div>
          <a
            class="author-name"
            href={route(l, author.path)}
            tabindex={copy ? -1 : undefined}
          >
            {author.title}
          </a>
          {#if author.demo}<span class="demo">{ui(l, 'demo')}</span>{/if}
          <p>{author.summary}</p>
        </div>
      </div>
      <a
        class="btn ghost"
        href={author.supportUrl}
        aria-label={ui(l, 'support_short') + ' · ' + author.title}
        tabindex={copy ? -1 : undefined}
      >
        {ui(l, 'support_short')}
      </a>
    </li>
  {/each}
  {#each demoNames as sample (sample)}
    <li class="author-card">
      <div class="author-identity">
        <div>
          <span class="author-name">{sample}</span>
          <p><span class="demo">{ui(l, 'demo')}</span></p>
        </div>
      </div>
      <button class="btn ghost" type="button" disabled>
        {ui(l, 'support_short')}
      </button>
    </li>
  {/each}
{/snippet}

<section
  class="author-support side-panel plate-frame"
  id="support-authors"
  aria-labelledby="support-heading"
>
  <div class="support-heading">
    <h2 id="support-heading">{ui(l, 'support_authors')}</h2>
    <p>{ui(l, 'support_intro')}</p>
  </div>
  <div class="author-list">
    <div
      class="author-viewport"
      id="author-cards"
      bind:this={viewport}
      class:moving={overflow && !paused}
    >
      <div
        class="author-track"
        style:--duration={Math.max(20, groupWidth / 34) + 's'}
      >
        <ul bind:this={group}>{@render cards(false)}</ul>
        {#if overflow && !paused}<ul class="copy" aria-hidden="true">
            {@render cards(true)}
          </ul>{/if}
      </div>
    </div>
    {#if overflow}
      <button
        class="btn ghost author-playback"
        type="button"
        aria-label={ui(l, paused ? 'resume_authors' : 'pause_authors')}
        title={ui(l, paused ? 'resume_authors' : 'pause_authors')}
        aria-controls="author-cards"
        onclick={() => (paused = !paused)}
      >
        {#if paused}<Play size={15} />{:else}<Pause size={15} />{/if}
      </button>
    {/if}
  </div>
</section>

<style>
  .author-support {
    display: grid;
    grid-template-columns: minmax(180px, 15rem) minmax(0, 1fr);
    align-items: center;
    gap: 12px 18px;
    min-width: 0;
  }
  .support-heading p,
  .author-identity p {
    color: var(--soft);
    line-height: 1.35;
  }
  .support-heading p {
    margin-top: 5px;
  }
  .author-list {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }
  .author-viewport {
    min-width: 0;
    flex: 1;
    overflow-x: auto;
    scrollbar-width: thin;
    container: author-rail / inline-size;
  }
  .author-viewport.moving {
    overflow: clip;
    mask-image: linear-gradient(
      to right,
      transparent,
      #000 24px,
      #000 calc(100% - 18px),
      transparent
    );
  }
  .author-track {
    display: flex;
    width: max-content;
  }
  .moving .author-track {
    animation: drift var(--duration, 35s) linear infinite;
  }
  @keyframes drift {
    to {
      transform: translateX(-50%);
    }
  }
  .moving:hover .author-track {
    animation-play-state: paused;
  }
  ul {
    display: flex;
    gap: 9px;
    padding: 2px 9px 2px 0;
    margin: 0;
    list-style: none;
  }
  .author-card {
    box-sizing: border-box;
    width: min(13rem, 100cqw);
    flex: none;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px;
    padding: 7px 8px;
    border: 1px solid var(--fillet);
    background: rgb(13 11 17 / 38%);
  }
  .author-identity {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 6px;
    overflow-wrap: anywhere;
  }
  .author-identity img {
    flex: none;
    margin: 0;
  }
  .author-name {
    font: 1.14rem var(--serif);
  }
  .author-identity p {
    font-size: 0.76rem;
  }
  .btn {
    min-height: 32px;
    padding: 4px 6px;
    font-size: 0.75rem;
    white-space: nowrap;
  }
  .btn:disabled {
    opacity: 0.44;
  }
  .author-playback {
    flex: none;
  }
  .moving:has(:focus-visible) {
    overflow-x: auto;
    mask-image: none;
  }
  .moving:has(:focus-visible) .author-track {
    animation: none;
  }
  .moving:has(:focus-visible) .copy {
    display: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .author-viewport.moving {
      overflow-x: auto;
      mask-image: none;
    }
    .moving .author-track {
      animation: none;
    }
    .copy,
    .author-playback {
      display: none;
    }
  }
  @media (max-width: 650px) {
    .author-support {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @container author-rail (max-width: 13rem) {
    .author-card {
      grid-template-columns: minmax(0, 1fr);
    }
    .author-card .btn {
      justify-self: start;
      white-space: normal;
      overflow-wrap: anywhere;
      max-width: 100%;
    }
  }
</style>
