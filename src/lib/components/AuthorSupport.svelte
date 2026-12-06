<script lang="ts">
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import type { Locale } from '../types/locale.ts';
  import type { Card } from '../types/views.ts';

  let { authors, l }: { authors: Card[]; l: Locale } = $props();
  let strip: HTMLUListElement | undefined = $state();
  let canScrollBack = $state(false);
  let canScrollForward = $state(false);

  function updateScroll() {
    if (!strip) return;
    canScrollBack = strip.scrollLeft > 1;
    canScrollForward =
      strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1;
  }

  $effect(() => {
    if (!strip) return;
    const observer = new ResizeObserver(updateScroll);
    observer.observe(strip);
    return () => observer.disconnect();
  });

  function scrollAuthors(direction: -1 | 1) {
    if (!strip) return;
    const first = strip.firstElementChild?.getBoundingClientRect().left;
    const second = strip.children[1]?.getBoundingClientRect().left;
    if (first === undefined || second === undefined) return;
    const reducedMotion = matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    strip.scrollBy({
      left: direction * (second - first),
      behavior: reducedMotion ? 'instant' : 'smooth',
    });
  }
</script>

<section
  class="author-support side-panel plate-frame"
  class:single={authors.length === 1}
  id="support-authors"
  aria-labelledby="support-heading"
>
  <div class="support-heading">
    <h2 id="support-heading">{ui(l, 'support_authors')}</h2>
    <p>{ui(l, 'support_intro')}</p>
    {#if canScrollBack || canScrollForward}
      <div class="author-controls">
        <button
          class="btn ghost"
          type="button"
          aria-label={ui(l, 'previous_authors')}
          aria-controls="author-cards"
          disabled={!canScrollBack}
          onclick={() => scrollAuthors(-1)}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          class="btn ghost"
          type="button"
          aria-label={ui(l, 'next_authors')}
          aria-controls="author-cards"
          disabled={!canScrollForward}
          onclick={() => scrollAuthors(1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    {/if}
  </div>
  <div class="author-list">
    <ul id="author-cards" bind:this={strip} onscroll={updateScroll}>
      {#each authors as author (author.id)}
        <li class="author-card">
          <div class="author-identity">
            {#if author.avatar}<img
                class="avatar"
                src={author.avatar}
                width="36"
                height="36"
                alt=""
              />{/if}
            <div>
              <a class="author-name" href={route(l, author.path)}>
                {author.title}
              </a>
              {#if author.demo}<span class="demo">{ui(l, 'demo')}</span>{/if}
              <p>{author.summary}</p>
            </div>
          </div>
          <a
            class="btn ghost"
            href={author.supportUrl}
            aria-label={ui(l, 'direct_support') + ' · ' + author.title}
          >
            {ui(l, 'direct_support')}
          </a>
        </li>
      {/each}
    </ul>
  </div>
</section>

<style>
  .author-support {
    display: grid;
    grid-template-columns: minmax(180px, 0.65fr) minmax(0, 2fr);
    align-items: center;
    gap: 16px 24px;
    min-width: 0;
  }
  .author-support.single {
    grid-template-columns: minmax(0, 16rem) minmax(0, 19rem);
    justify-content: center;
  }
  .support-heading p,
  .author-identity p {
    color: var(--soft);
    line-height: 1.4;
  }
  .support-heading p {
    margin-top: 6px;
  }
  .author-list {
    min-width: 0;
  }
  ul {
    display: flex;
    gap: 12px;
    padding: 2px;
    margin: 0;
    list-style: none;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scroll-padding-inline: 2px;
    scrollbar-color: #807089 #221e2a;
    scrollbar-width: thin;
  }
  .author-card {
    flex: 0 0 min(100%, 19rem);
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 16px;
    padding: 9px 11px;
    border: 1px solid var(--fillet);
    background: rgb(13 11 17 / 38%);
    scroll-snap-align: start;
  }
  .author-identity {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 8px;
  }
  .author-identity img {
    flex: none;
    margin: 0;
  }
  .author-name {
    font: 1.35rem var(--serif);
  }
  .author-identity p {
    font-size: 0.9rem;
    overflow-wrap: anywhere;
  }
  .btn {
    min-height: 36px;
    padding: 6px 10px;
    font-size: 0.85rem;
  }
  .author-controls {
    display: flex;
    gap: 6px;
    margin-top: 8px;
  }
  .author-controls button:disabled {
    opacity: 0.45;
    cursor: default;
  }
  @media (max-width: 650px) {
    .author-support,
    .author-support.single {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
