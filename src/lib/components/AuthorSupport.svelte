<script lang="ts">
  import PersonaAvatar from './PersonaAvatar.svelte';
  import { tick } from 'svelte';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import type { Locale } from '../types/locale.ts';
  import type { Card } from '../types/views.ts';

  let { authors, l }: { authors: Card[]; l: Locale } = $props();
  // The animation moves at a fixed number of CSS pixels per second.
  const speed = 34;
  let paused = $state(false);
  let hovered = $state(false);
  let focused = $state(false);
  let touchMode = $state(false);
  let locked = $state(false);
  let heldPointer: number | undefined;
  let contact: AbortController | undefined;
  let lastMotion = 0;
  const idleDelay = 1500;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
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

  $effect(() => () => {
    clearTimeout(idleTimer);
    contact?.abort();
  });

  $effect(() => {
    const element = track;
    const width = groupWidth;
    if (!element || !overflow || paused || width <= 0) return;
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
    return () => {
      if (animation === next) {
        phase = animationOffset(next, width);
        next.cancel();
        animation = undefined;
      }
    };
  });

  function enterManual() {
    if (!viewport || !overflow || paused) return;
    if (animation) {
      phase = animationOffset(animation, groupWidth);
      animation.cancel();
      animation = undefined;
    }
    // At the loop seam, use the closer end of the single scrollable list.
    const end = Math.max(0, groupWidth - viewport.clientWidth);
    viewport.scrollLeft =
      phase - end > groupWidth - phase ? 0 : Math.min(phase, end);
    paused = true;
  }

  $effect(() => {
    if (overflow && (hovered || focused || touchMode || locked) && !paused) {
      enterManual();
    }
  });

  function resumeIfIdle() {
    if (
      !viewport ||
      !paused ||
      hovered ||
      focused ||
      touchMode ||
      locked ||
      contact ||
      heldPointer !== undefined
    )
      return;
    phase = wrap(viewport.scrollLeft, groupWidth);
    viewport.scrollLeft = 0;
    paused = false;
  }

  function pointerEnter(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    hovered = true;
    enterManual();
  }

  function pointerLeave(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    hovered = false;
    resumeIfIdle();
  }

  function pointerDown(event: PointerEvent) {
    if (!overflow) return;
    heldPointer = event.pointerId;
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      clearTimeout(idleTimer);
      idleTimer = undefined;
      // Keep the tapped link mounted until the browser distinguishes a tap from a swipe.
      if (
        animation &&
        event.target instanceof Element &&
        event.target.closest('a') &&
        viewport &&
        animationOffset(animation, groupWidth) >
          groupWidth - viewport.clientWidth
      ) {
        animation.pause();
        return;
      }
      touchMode = true;
      enterManual();
    }
  }

  function releasePointer(event: PointerEvent) {
    if (heldPointer !== event.pointerId) return;
    heldPointer = undefined;
    if (animation && animation.playState === 'paused') {
      if (event.type === 'pointerup') {
        animation.play();
        return;
      }
      touchMode = true;
      enterManual();
    }
    if (touchMode) scheduleResume();
    else resumeIfIdle();
  }

  // Native panning cancels pointer events before the finger lifts. Listen on
  // the original target because it may be a loop copy removed during the swipe.
  function touchStart(event: TouchEvent) {
    if (!overflow || !event.target || contact) return;
    contact = new AbortController();
    const options = { passive: true, signal: contact.signal };
    event.target.addEventListener('touchend', finishTouch, options);
    event.target.addEventListener('touchcancel', finishTouch, options);
  }

  function finishTouch() {
    contact?.abort();
    contact = undefined;
    scheduleResume();
  }

  function checkIdle() {
    idleTimer = undefined;
    if (!touchMode || contact || heldPointer !== undefined) return;
    const remaining = idleDelay - (performance.now() - lastMotion);
    if (remaining > 0) {
      idleTimer = setTimeout(checkIdle, remaining);
      return;
    }
    touchMode = false;
    resumeIfIdle();
  }

  function scheduleResume() {
    if (!touchMode || contact || heldPointer !== undefined) return;
    lastMotion = performance.now();
    if (idleTimer === undefined) idleTimer = setTimeout(checkIdle, idleDelay);
  }

  function wheel(event: WheelEvent) {
    if (
      !overflow ||
      (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))
    )
      return;
    if (!hovered && !focused) touchMode = true;
    enterManual();
    scheduleResume();
  }

  async function focusIn(event: FocusEvent) {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible'))
      return;
    focused = true;
    enterManual();
    await tick();
    if (target !== viewport)
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function focusOut(event: FocusEvent) {
    if (
      event.relatedTarget instanceof Node &&
      viewport?.contains(event.relatedTarget)
    )
      return;
    focused = false;
    resumeIfIdle();
  }

  function keyDown(event: KeyboardEvent) {
    if (!overflow || event.target !== viewport || event.code !== 'Space')
      return;
    event.preventDefault();
    locked = !locked;
    if (locked) enterManual();
    else resumeIfIdle();
  }
</script>

<svelte:window onpointerup={releasePointer} onpointercancel={releasePointer} />

{#snippet cards(copy: boolean)}
  {#each authors as author (author.id)}
    {@const action = ui(
      l,
      author.studioSupport ? 'stage_studio' : 'support_short',
    )}
    <li class="author-card">
      <div class="author-identity">
        {#if author.persona || author.avatar}
          <PersonaAvatar src={author.avatar} size={31} />
        {/if}
        <div>
          <a
            class="author-name"
            title={author.title}
            href={route(l, author.path)}
            tabindex={copy ? -1 : undefined}
          >
            {author.title}
          </a>
          {#if author.demo}<span class="demo">{ui(l, 'demo')}</span>{/if}
          <p title={author.summary}>{author.summary}</p>
        </div>
      </div>
      <a
        class="btn ghost"
        href={author.studioSupport
          ? route(l, '/treasury/#support')
          : author.supportUrl}
        aria-label={action + ' · ' + (author.beneficiary ?? author.title)}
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
    <h2 id="support-heading">
      <a href={route(l, '/network/')}>{ui(l, 'network')}</a>
    </h2>
    <p>{ui(l, 'community_intro')}</p>
  </div>
  <span id="author-scroll-hint" hidden>{ui(l, 'author_scroll_hint')}</span>
  <div class="author-list">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (The scrollable region needs keyboard focus and controls.) -->
    <div
      class="author-viewport"
      id="author-cards"
      role="region"
      aria-labelledby="support-heading"
      bind:this={viewport}
      aria-describedby={overflow ? 'author-scroll-hint' : undefined}
      aria-keyshortcuts={overflow ? 'Space' : undefined}
      tabindex={overflow ? 0 : undefined}
      class:moving={overflow && !paused}
      class:show-scrollbar={overflow && (hovered || focused || touchMode)}
      onpointerenter={pointerEnter}
      onpointerleave={pointerLeave}
      onpointerdown={pointerDown}
      ontouchstart={touchStart}
      onwheel={wheel}
      onscroll={scheduleResume}
      onfocusin={focusIn}
      onfocusout={focusOut}
      onkeydown={keyDown}
    >
      <div class="author-track" bind:this={track}>
        <ul bind:this={group}>{@render cards(false)}</ul>
        {#if overflow && !paused}<ul class="copy" aria-hidden="true">
            {@render cards(true)}
          </ul>{/if}
      </div>
    </div>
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
  .support-heading a {
    text-decoration: underline;
    text-decoration-color: var(--fillet);
    text-decoration-thickness: 1px;
    text-underline-offset: 0.16em;
  }
  .support-heading a:hover,
  .support-heading a:focus-visible {
    color: var(--lav);
    text-decoration-color: currentColor;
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
    overscroll-behavior-x: none;
    scrollbar-width: thin;
    scrollbar-color: transparent transparent;
    container: author-rail / inline-size;
  }
  .author-viewport.show-scrollbar {
    scrollbar-color: #82708e #211a2b;
  }
  .author-viewport::-webkit-scrollbar {
    height: 6px;
  }
  .author-viewport::-webkit-scrollbar-thumb,
  .author-viewport::-webkit-scrollbar-track {
    background: transparent;
  }
  .author-viewport.show-scrollbar::-webkit-scrollbar-thumb {
    background: #82708e;
  }
  .author-viewport.show-scrollbar::-webkit-scrollbar-track {
    background: #211a2b;
  }
  .author-viewport.moving {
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
    width: min(256px, 100cqw);
    flex: none;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 4px;
    padding: 7px 6px;
    border: 1px solid var(--fillet);
    background: rgb(13 11 17 / 38%);
  }
  .author-identity {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 6px;
  }
  .author-identity > div {
    min-width: 0;
  }
  .author-name,
  .author-identity p {
    display: block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .author-name {
    font: 1rem var(--serif);
  }
  .author-identity p {
    font-size: 0.76rem;
  }
  .btn {
    min-height: 32px;
    padding: 4px;
    font-size: 0.75rem;
    white-space: nowrap;
  }
  .btn:disabled {
    opacity: 0.44;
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
