<script lang="ts">
  import { BookOpen } from '@lucide/svelte';
  import { ui } from '../i18n/ui.ts';
  import { route, asset } from '../i18n/paths.ts';
  import type { Card } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import SocialArc from '../components/SocialArc.svelte';
  import AuthorSupport from '../components/AuthorSupport.svelte';
  import DirectionWindows from '../components/DirectionWindows.svelte';
  import Story from '../components/Story.svelte';
  import Rows from '../components/Rows.svelte';
  let {
    l,
    authors,
    publications,
    directions,
    events,
    socialLinks,
    heroAlt,
  }: {
    l: Locale;
    authors: Card[];
    publications: Card[];
    directions: Card[];
    events: Card[];
    socialLinks: Record<string, string>;
    heroAlt: string;
  } = $props();
</script>

<svelte:head>
  <title>Interweb Citadel</title><meta
    name="description"
    content={ui(l, 'intro')}
  />
</svelte:head>
<div class="wrap folio">
  <div class="folio-lead">
    <section class="hero plate-frame">
      <div class="tracery" aria-hidden="true"><i></i><i></i><i></i></div>
      <SocialArc {l} links={socialLinks}>
        <div class="hero-photo">
          <img
            fetchpriority="high"
            width="1536"
            height="1024"
            src={asset('media/citadel.webp')}
            alt={heroAlt}
          />
        </div>
      </SocialArc>
      <div class="hero-inner">
        <div class="hero-type">
          <div class="eyebrow line">{ui(l, 'studio')}</div>
          <h1>Interweb <em>Citadel</em></h1>
          <p>{ui(l, 'intro')}</p>
          <time class="date" datetime="2025-12-06">{ui(l, 'since_date')}</time>
        </div>
      </div>
      <DirectionWindows {directions} {l} />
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
