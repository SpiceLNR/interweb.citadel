<script lang="ts">
  import {
    BookOpen,
    FolderOpen,
    CodeXml,
    Hammer,
    AudioLines,
    Feather,
    Boxes,
    ChevronRight,
    Landmark,
  } from '@lucide/svelte';
  import { ui } from '../i18n/ui.ts';
  import { route, asset } from '../i18n/paths.ts';
  import type { Card } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import Story from '../components/Story.svelte';
  import Rows from '../components/Rows.svelte';
  let {
    l,
    authors,
    publications,
    projects,
    directions,
    events,
    heroAlt,
  }: {
    l: Locale;
    authors: Card[];
    publications: Card[];
    projects: Card[];
    directions: Card[];
    events: Card[];
    heroAlt: string;
  } = $props();
  const icons = {
    development: CodeXml,
    workshop: Hammer,
    media: AudioLines,
    creative: Feather,
  };
</script>

<svelte:head>
  <title>Interweb Citadel</title><meta
    name="description"
    content={ui(l, 'intro')}
  />
</svelte:head>
<section class="hero">
  <div class="hero-photo">
    <img
      fetchpriority="high"
      width="1536"
      height="1024"
      src={asset('media/citadel.webp')}
      alt={heroAlt}
    />
  </div>
  <div class="wrap hero-inner">
    <div class="hero-type">
      <div class="eyebrow line">{ui(l, 'studio')}</div>
      <h1>Interweb<br /><em>Citadel</em></h1>
      <p>{ui(l, 'intro')}</p>
      <div class="actions">
        <a class="btn primary" href={route(l, '/chronicle/')}>
          <BookOpen size={17} />{ui(l, 'read_chronicle')}
        </a><a class="btn ghost" href={route(l, '/projects/')}>
          <FolderOpen size={17} />{ui(l, 'explore_projects')}
        </a>
      </div>
    </div>
  </div>
</section>
<nav class="strip" aria-label={ui(l, 'directions')}>
  <div class="wrap dir-grid">
    {#each directions as d}{@const Icon =
        icons[d.id as keyof typeof icons] ?? Boxes}<a
        class={'dir ' + d.direction}
        href={route(l, d.path)}
      >
        <span class="dir-icon">
          <Icon
            size={21}
            strokeWidth={1.4}
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </span><span>
          <strong>{d.title}</strong><small>{d.summary}</small>
        </span><ChevronRight size={14} class="chev" />
      </a>{/each}
  </div>
</nav>
<div class="wrap home">
  {#if publications.length}<section>
      <div class="section-head">
        <div>
          <div class="eyebrow line">{ui(l, 'recent')}</div>
          <h2>{ui(l, 'from_chronicle')}</h2>
        </div>
        <a class="section-link" href={route(l, '/chronicle/')}>
          <BookOpen size={15} />{ui(l, 'view_all')}
        </a>
      </div>
      <div class="card-grid">
        {#each publications as item}<Story {item} {l} />{/each}
      </div>
    </section>{/if}
  <div class="lower">
    {#if projects.length}<section>
        <div class="section-head">
          <h2>{ui(l, 'featured_projects')}</h2>
          <a class="section-link" href={route(l, '/projects/')}>
            {ui(l, 'projects')}
          </a>
        </div>
        <Rows {l} items={projects} />
      </section>{/if}{#if events.length}<section>
        <div class="section-head">
          <h2>{ui(l, 'latest_events')}</h2>
          <a class="section-link" href={route(l, '/archives/')}>
            {ui(l, 'archives')}
          </a>
        </div>
        <Rows {l} items={events} />
      </section>{/if}
  </div>
  {#if authors.length}
    <section class="author-support" id="support-authors">
      <h2>{ui(l, 'support_authors')}</h2>
      <p>{ui(l, 'support_intro')}</p>
      {#each authors as author}
        <div class="author-row">
          <div>
            <a class="author-name" href={route(l, author.path)}>
              {author.title}
            </a>
            {#if author.demo}<span class="demo">{ui(l, 'demo')}</span>{/if}
            <p>{author.summary}</p>
          </div>
          <a
            class="btn ghost"
            href={author.supportUrl}
            aria-label={ui(l, 'direct_support') + ' · ' + author.title}
          >
            {ui(l, 'direct_support')}
          </a>
        </div>
      {/each}
      <a class="section-link" href={route(l, '/treasury/')}>
        {ui(l, 'all_drives')}
      </a>
    </section>
  {:else}<section class="support">
      <Landmark size={32} />
      <div>
        <h2>{ui(l, 'treasury')}</h2>
        <p>{ui(l, 'treasury_intro')}</p>
      </div>
      <a class="btn ghost" href={route(l, '/treasury/')}>
        {ui(l, 'open_treasury')}
      </a>
    </section>{/if}
</div>

<style>
  .author-support {
    margin-top: 3rem;
    border-block: 1px solid var(--line);
    padding: 1.5rem 0;
  }
  .author-support h2 {
    font-size: 2rem;
  }
  .author-support p {
    color: var(--soft);
  }
  .author-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.75rem;
    padding: 1rem 0;
    border-bottom: 1px solid var(--line);
  }
  .author-name {
    font: 1.5rem var(--serif);
    margin-right: 0.5rem;
    color: var(--lav);
  }
  .author-support .section-link {
    margin-top: 1rem;
  }
</style>
