<script lang="ts">
  import { BookOpen } from '@lucide/svelte';
  import { onMount, tick } from 'svelte';
  import { ui } from '../i18n/ui.ts';
  import { route, asset } from '../i18n/paths.ts';
  import type { Card } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import type { SupportHonours } from '../schemas/support-ranking.ts';
  import HonourWindow from '../components/HonourWindow.svelte';
  import SocialArc from '../components/SocialArc.svelte';
  import ThanksStrip from '../components/ThanksStrip.svelte';
  import AuthorSupport from '../components/AuthorSupport.svelte';
  import DirectionWindows from '../components/DirectionWindows.svelte';
  import Story from '../components/Story.svelte';
  import Rows from '../components/Rows.svelte';
  let {
    l,
    supporters,
    authors,
    publications,
    directions,
    events,
    socialLinks,
    heroAlt,
    honours,
  }: {
    l: Locale;
    supporters: string[];
    authors: Card[];
    publications: Card[];
    directions: Card[];
    events: Card[];
    socialLinks: Record<string, string>;
    heroAlt: string;
    honours: SupportHonours;
  } = $props();
  let roseOpen = $state(false);
  let revealControl: HTMLButtonElement;
  let roseControl: HTMLButtonElement;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function stopTimer() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  }
  function startTimer() {
    stopTimer();
    timer = setTimeout(revealRose, 10_000);
  }
  function revealRose() {
    stopTimer();
    const hadFocus = document.activeElement === revealControl;
    roseOpen = true;
    if (hadFocus)
      void tick().then(() => roseControl?.focus({ preventScroll: true }));
  }
  function returnHonours() {
    const hadFocus = document.activeElement === roseControl;
    roseOpen = false;
    startTimer();
    if (hadFocus)
      void tick().then(() => revealControl?.focus({ preventScroll: true }));
  }
  onMount(() => {
    const mobile = window.matchMedia('(max-width: 1000px)');
    const sync = () => {
      stopTimer();
      roseOpen = false;
      if (mobile.matches) startTimer();
    };
    sync();
    mobile.addEventListener('change', sync);
    return () => {
      stopTimer();
      mobile.removeEventListener('change', sync);
    };
  });
</script>

<svelte:head>
  <title>Interweb Citadel</title><meta
    name="description"
    content={ui(l, 'intro')}
  />
</svelte:head>
{#if supporters.length}<ThanksStrip {l} names={supporters} />{/if}
<div class="wrap folio" class:withThanks={supporters.length > 0}>
  <div class="folio-lead">
    <section class="hero plate-frame">
      <div class="tracery" aria-hidden="true"><i></i><i></i><i></i></div>
      <div
        class="hero-gallery"
        class:rose-open={roseOpen}
        data-honours-state={roseOpen ? 'rose' : 'rankings'}
      >
        <div class="hero-rose">
          <SocialArc {l} links={socialLinks}>
            <div class="hero-photo">
              <img
                fetchpriority="high"
                width="1536"
                height="1024"
                src={asset('media/citadel.webp')}
                alt={heroAlt}
              />
              <button
                class="rose-control"
                type="button"
                bind:this={roseControl}
                aria-label={ui(l, 'honour_reveal_rankings')}
                aria-controls="honour-panel-patrons honour-panel-donors"
                onclick={returnHonours}
              ></button>
            </div>
          </SocialArc>
        </div>
        <div class="hero-inner">
          <div class="hero-type">
            <div class="eyebrow line">{ui(l, 'studio')}</div>
            <h1>Interweb <em>Citadel</em></h1>
            <p>{ui(l, 'intro')}</p>
            <time class="date" datetime="2025-12-06">
              {ui(l, 'since_date')}
            </time>
          </div>
        </div>
        <DirectionWindows {directions} {l} />
        <div class="honour-left" id="honour-panel-patrons">
          <HonourWindow {l} kind="patrons" ranking={honours.patrons} />
        </div>
        <div class="honour-right" id="honour-panel-donors">
          <HonourWindow {l} kind="donors" ranking={honours.donors} />
        </div>
        <button
          class="honour-reveal"
          type="button"
          bind:this={revealControl}
          aria-label={ui(l, 'honour_reveal_rose')}
          onclick={revealRose}
        ></button>
      </div>
    </section>
  </div>
  {#if authors.length}<AuthorSupport {authors} {l} />{/if}
  <section class="folio-records side-panel plate-frame">
    <div class="section-head">
      <div>
        <div class="eyebrow line">{ui(l, 'recent')}</div>
        <h2>{ui(l, 'from_chronicle')}</h2>
      </div>
      <a class="section-link" href={route(l, '/chronicle/')}>
        <BookOpen size={15} />{ui(l, 'view_all')}
      </a>
    </div>
    {#if publications.length}
      <div class="card-grid">
        {#each publications as item}<Story {item} {l} />{/each}
      </div>
    {:else}
      <p class="chronicle-empty">{ui(l, 'chronicle_empty')}</p>
    {/if}
  </section>
  {#if events.length}<section class="folio-events side-panel plate-frame">
      <div class="section-head">
        <h2>{ui(l, 'latest_events')}</h2>
        <a class="section-link" href={route(l, '/archives/')}>
          {ui(l, 'archives')}
        </a>
      </div>
      <Rows {l} items={events} />
    </section>{/if}
</div>

<style>
  .folio.withThanks {
    padding-top: 0;
  }
  .hero-gallery {
    width: 100%;
    display: grid;
    grid-template-columns:
      minmax(0, 1fr) minmax(0, clamp(28rem, 43vw, 36rem))
      minmax(0, 1fr);
    grid-template-areas: 'patrons rose donors' 'patrons intro donors' 'sections sections sections';
    align-items: center;
    justify-items: center;
  }
  .hero-gallery :global(#directions) {
    grid-area: sections;
    /* The dissolving desktop glass stays behind the section strip. */
    z-index: 1;
  }
  .honour-reveal,
  .rose-control {
    display: none;
  }
  .honour-left {
    grid-area: patrons;
  }
  .honour-right {
    grid-area: donors;
  }
  .honour-left,
  .honour-right {
    width: min(100%, 15rem);
    min-width: 0;
    align-self: stretch;
    margin-top: 3.2rem;
    /* Reserve the original grid height, but anchor the compact windows below
       so a wrapped central title never adds empty space beneath rank V. */
    min-height: 28.3rem;
    transform: translateY(31px);
    display: flex;
    justify-content: center;
  }
  .hero-rose {
    grid-area: rose;
    min-width: 0;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .hero-inner {
    grid-area: intro;
  }
  @container viewport (max-width: 62.5rem) {
    .hero-gallery {
      /* Both versions occupy the very same grid row; nothing below moves. */
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-areas: 'stage stage' 'intro intro' 'sections sections';
      column-gap: 0.4rem;
    }
    .hero-rose {
      grid-area: stage;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transform: scale(0.97);
      transition:
        opacity 0.55s ease,
        transform 0.8s cubic-bezier(0.22, 0.75, 0.2, 1),
        visibility 0s linear 0.55s;
    }
    .rose-open .hero-rose {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: none;
      transition:
        opacity 0.65s ease 0.12s,
        transform 0.85s cubic-bezier(0.22, 0.75, 0.2, 1),
        visibility 0s;
    }
    .honour-left,
    .honour-right {
      grid-row: 1;
      width: min(calc(100% + 10px), 15rem);
      margin-top: 0;
      min-height: 0;
      transform: none;
      opacity: 1;
      visibility: visible;
      z-index: 2;
      transition:
        transform 0.88s cubic-bezier(0.22, 0.75, 0.2, 1),
        opacity 0.65s ease,
        visibility 0s;
    }
    .honour-left {
      grid-column: 1;
      justify-self: end;
    }
    .honour-right {
      grid-column: 2;
      justify-self: start;
    }
    .rose-open .honour-left,
    .rose-open .honour-right {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition:
        transform 0.88s cubic-bezier(0.22, 0.75, 0.2, 1),
        opacity 0.75s ease,
        visibility 0s linear 0.88s;
    }
    .rose-open .honour-left {
      transform: translateX(-65vw);
    }
    .rose-open .honour-right {
      transform: translateX(65vw);
    }
    .honour-reveal {
      display: block;
      grid-area: stage;
      width: calc(100% + 20px);
      align-self: stretch;
      justify-self: center;
      z-index: 3;
      background: transparent;
      border: 0;
      cursor: pointer;
    }
    .rose-open .honour-reveal {
      visibility: hidden;
      pointer-events: none;
    }
    .rose-control {
      display: block;
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border-radius: 50%;
      background: transparent;
      border: 0;
      cursor: pointer;
      z-index: 1;
    }
    .honour-reveal:focus-visible,
    .rose-control:focus-visible {
      outline: 2px solid var(--lav);
      outline-offset: 4px;
    }
  }
  @container viewport (max-width: 22.5rem) {
    .honour-left,
    .honour-right {
      width: min(calc(100% + 14px), 15rem);
    }
    .honour-reveal {
      width: calc(100% + 28px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hero-rose,
    .rose-open .hero-rose,
    .honour-left,
    .honour-right,
    .rose-open .honour-left,
    .rose-open .honour-right {
      transition: none;
    }
  }
</style>
