<script lang="ts">
  import { Pause, Play } from '@lucide/svelte';
  import { tick, untrack } from 'svelte';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import type { Locale } from '../types/locale.ts';
  import type { Card } from '../types/views.ts';

  let { authors, l }: { authors: Card[]; l: Locale } = $props();
  // The animation moves at a fixed number of CSS pixels per second.
  const speed = 34;
  let paused = $state(false);
  let hovered = $state(false);
  let reducedMotion = $state(false);
  let motionOptIn = $state(false);
  const motionKey = 'citadel-author-motion';
  const motionAllowed = $derived(!reducedMotion || motionOptIn);
  let track = $state<HTMLDivElement>();
  let animation: Animation | undefined;
  let phase = 0;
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
  const wrap = (offset: number, width: number) =>
    width > 0 ? ((offset % width) + width) % width : 0;

  function animationOffset(active: Animation, width: number) {
    const elapsed = active.currentTime;
    return wrap(
      typeof elapsed === 'number' ? (elapsed / 1000) * speed : phase,
      width,
    );
  }

  $effect(() => {
    const view = viewport;
    const list = group;
    const count = authors.length + demoNames.length;
    if (!view || !list) return;
    const measure = () => {
      groupWidth = list.getBoundingClientRect().width;
      // A single card must stay still even when its trailing gap overflows.
      overflow = count > 1 && groupWidth > view.clientWidth + 1;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    observer.observe(list);
    return () => observer.disconnect();
  });

  function rememberMotion(enabled: boolean) {
    motionOptIn = enabled;
    try {
      if (enabled) sessionStorage.setItem(motionKey, 'on');
      else sessionStorage.removeItem(motionKey);
    } catch {
      // Animation remains controllable if browser storage is unavailable.
    }
  }

  $effect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = media.matches;
    try {
      motionOptIn = media.matches && sessionStorage.getItem(motionKey) === 'on';
    } catch {
      motionOptIn = false;
    }
    const update = () => {
      reducedMotion = media.matches;
      // A new operating-system preference takes precedence over an old opt-in.
      if (media.matches) {
        rememberMotion(false);
        if (viewport) viewport.scrollLeft = 0;
      }
    };
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  });

  $effect(() => {
    const element = track;
    const width = groupWidth;
    if (!element || !overflow || paused || !motionAllowed || width <= 0) return;
    const next = element.animate(
      [
        { transform: 'translateX(0)' },
        { transform: `translateX(-${width}px)` },
      ],
      {
        duration: (width / speed) * 1000,
        iterations: Infinity,
        easing: 'linear',
      },
    );
    animation = next;
    next.currentTime = (wrap(phase, width) / speed) * 1000;
    if (untrack(() => hovered)) next.pause();
    return () => {
      if (animation === next) {
        phase = animationOffset(next, width);
        next.cancel();
        animation = undefined;
      }
    };
  });

  $effect(() => {
    const hold = hovered;
    if (animation) {
      if (hold) animation.pause();
      else animation.play();
    }
  });

  function enterManual() {
    if (!viewport || !overflow || paused || !motionAllowed) return;
    if (animation) {
      phase = animationOffset(animation, groupWidth);
      animation.cancel();
      animation = undefined;
    }
    // Both copies remain present, so pausing near the seam does not jump.
    viewport.scrollLeft = phase;
    paused = true;
  }

  function resume() {
    if (!viewport) return;
    if (reducedMotion) rememberMotion(true);
    phase = wrap(viewport.scrollLeft, groupWidth);
    viewport.scrollLeft = 0;
    paused = false;
  }

  function togglePlayback() {
    if (paused || !motionAllowed) resume();
    else {
      enterManual();
      if (reducedMotion) {
        // Keep the clone for a seamless manual pause, but do not auto-play after reload.
        try {
          sessionStorage.removeItem(motionKey);
        } catch {
          // The current pause still works without browser storage.
        }
      }
    }
  }

  function pointerDown(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.pointerType === 'pen')
      enterManual();
  }

  function wheel(event: WheelEvent) {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey)
      enterManual();
  }

  async function focusIn(event: FocusEvent) {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible'))
      return;
    enterManual();
    await tick();
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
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
      role="region"
      aria-labelledby="support-heading"
      bind:this={viewport}
      class:moving={overflow && !paused && motionAllowed}
      onpointerenter={(event) => {
        if (event.pointerType === 'mouse') hovered = true;
      }}
      onpointerleave={(event) => {
        if (event.pointerType === 'mouse') hovered = false;
      }}
      onpointerdown={pointerDown}
      onwheel={wheel}
      onfocusin={focusIn}
    >
      <div class="author-track" bind:this={track}>
        <ul bind:this={group}>{@render cards(false)}</ul>
        {#if overflow && motionAllowed}<ul class="copy" aria-hidden="true">
            {@render cards(true)}
          </ul>{/if}
      </div>
    </div>
    {#if overflow}
      <button
        class="btn ghost author-playback"
        type="button"
        aria-label={ui(
          l,
          !motionAllowed
            ? 'start_authors'
            : paused
              ? 'resume_authors'
              : 'pause_authors',
        )}
        title={ui(
          l,
          !motionAllowed
            ? 'start_authors'
            : paused
              ? 'resume_authors'
              : 'pause_authors',
        )}
        aria-controls="author-cards"
        onclick={togglePlayback}
      >
        {#if paused || !motionAllowed}<Play size={15} />{:else}<Pause
            size={15}
          />{/if}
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
    scrollbar-width: none;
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
    will-change: transform;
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
