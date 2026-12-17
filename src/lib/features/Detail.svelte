<script lang="ts">
  import PersonaAvatar from '../components/PersonaAvatar.svelte';
  import type { Detail } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import Rows from '../components/Rows.svelte';
  import Platforms from '../components/Platforms.svelte';
  import { date } from '../i18n/content.ts';
  import { ui } from '../i18n/ui.ts';
  import { route } from '../i18n/paths.ts';
  import { CalendarDays, Play } from '@lucide/svelte';
  let { l, model }: { l: Locale; model: Detail } = $props();
  let item = $derived(model.item);
  const isPublication = $derived(model.section === 'chronicle');
  const linkedProjects = $derived(
    model.groups.find((group) => group.title === 'projects')?.items ?? [],
  );
  let projectGoals = $derived(
    model.section === 'projects'
      ? (model.groups.find((group) => group.title === 'goals')?.items ?? [])
      : [],
  );
  let loaded = $state<string[]>([]);
  const primary = ['related', 'projects', 'events', 'goals'];
</script>

<svelte:head>
  <title>{item.title} · Interweb Citadel</title><meta
    name="description"
    content={item.summary}
  />
</svelte:head>
<div class={'wrap page ' + item.direction} class:chronicle-page={isPublication}>
  <div class="crumb">
    <a href={route(l)}>{ui(l, 'citadel')}</a> / {#if model.section === 'directions'}{ui(
        l,
        'directions',
      )}{:else}<a
        href={route(
          l,
          item.persona
            ? '/network/?group=masquerade'
            : '/' + model.section + '/',
        )}
      >
        {ui(l, item.persona ? 'masquerade' : model.section)}
      </a>{/if} / {item.title}
  </div>
  <header
    class={'page-heading ' + item.direction}
    class:plate-frame={isPublication}
  >
    <div class="eyebrow card-tag">
      <i></i>{item.badge}{#if item.demo}<span class="demo">
          {ui(l, 'demo')}
        </span>{/if}
    </div>
    {#if item.persona}<PersonaAvatar
        src={item.avatar}
        size={104}
      />{:else if item.avatar}<img
        class="avatar"
        src={item.avatar}
        width="104"
        height="104"
        alt=""
      />{/if}
    <h1 lang={item.lang}>{item.title}</h1>
    <p lang={item.lang}>{item.summary}</p>
    {#if item.date}<time class="date">
        <CalendarDays size={14} />{date(item.date, l)}
      </time>{/if}{#if l !== item.lang}<small>
        {ui(l, 'original')} · {item.lang}
      </small>{/if}
    {#if isPublication && linkedProjects.length}
      <nav class="publication-projects" aria-label={ui(l, 'projects')}>
        {#each linkedProjects as project}
          <a class="text-link" href={route(l, project.path)}>{project.title}</a>
        {/each}
      </nav>
    {/if}
    {#if item.studioSupport}
      <div class="actions">
        <a class="btn primary" href={route(l, '/treasury/#support')}>
          {ui(l, 'stage_studio')}
        </a>
      </div>
    {:else if item.supportUrl}<div class="actions">
        <a class="btn primary" href={item.supportUrl}>
          {item.persona
            ? ui(l, 'stage_support')
            : ui(l, 'direct_support')}{#if item.beneficiary}
            · {item.beneficiary}{/if}
        </a>
      </div>{/if}
    {#if projectGoals.length}
      <div class="actions">
        <a
          class="btn ghost"
          href={projectGoals.length === 1
            ? route(l, projectGoals[0].path)
            : '#project-goals'}
        >
          {ui(l, 'support_project')}
        </a>
      </div>
    {/if}
  </header>
  {#if item.image}
    {#if item.image.src.endsWith('/media/hydra.webp')}<picture>
        <source
          media="(prefers-reduced-motion: no-preference)"
          srcset={item.image.src.replace('.webp', '.gif')}
        />
        <img
          class="detail-cover project-cover"
          src={item.image.src}
          alt={item.image.alt}
        />
      </picture>{:else}
      <img
        class="detail-cover"
        class:project-cover={model.section === 'projects'}
        class:article-cover={isPublication}
        src={item.image.src}
        alt={item.image.alt}
      />
    {/if}{/if}
  <div class="detail-grid">
    <article
      class:plate-frame={isPublication}
      class:publication-body={isPublication}
    >
      {#if model.section === 'network' && model.body.length}<h2>
          {ui(l, item.persona ? 'stage_story' : 'biography')}
        </h2>{/if}
      {#each model.body as p}<p class="bodycopy" lang={item.lang}>
          {p}
        </p>{/each}{#each model.media as m}{#if !m.embed}<img
            src={m.src}
            alt={m.alt}
          />{:else if loaded.includes(m.src)}<iframe
            src={m.src}
            title={m.alt}
            allowfullscreen
          ></iframe>{:else}<button
            class="btn ghost"
            onclick={() => (loaded = [...loaded, m.src])}
          >
            <Play size={16} />{ui(l, 'load_video')} · {m.alt}
          </button>{/if}{/each}
      {#if model.notes.length}<section class="sub">
          <h2>
            {ui(l, model.section === 'projects' ? 'current_work' : 'history')}
          </h2>
          {#each model.notes as n}<div class="note">
              <small>{date(n.date, l)}</small>
              <p>{n.text}</p>
            </div>{/each}
        </section>{/if}
      {#each model.groups.filter((g) => primary.includes(g.title) && g.items.length && !(isPublication && g.title === 'projects')) as g}<section
          id={g.title === 'goals' ? 'project-goals' : undefined}
          class="sub"
        >
          <h2>{ui(l, g.title)}</h2>
          <Rows {l} items={g.items} />
        </section>{/each}{#if model.links.length}<section class="sub">
          <h2>
            {ui(l, model.section === 'network' ? 'personal_links' : 'sources')}
          </h2>
          {#each model.links as a}<p>
              <a href={a.url} class="text-link">{a.label}</a>
            </p>{/each}
        </section>{/if}<Platforms
        {l}
        items={model.platforms}
        heading={model.section === 'network'
          ? 'personal_platforms'
          : 'platforms'}
      />
    </article>
    <aside>
      {#each model.groups.filter((g) => !primary.includes(g.title) && g.items.length && !(isPublication && g.title === 'projects')) as g}<section>
          <h3>{ui(l, g.title)}</h3>
          <Rows {l} items={g.items} />
        </section>{/each}{#if model.meta.length}<section>
          <h3>{ui(l, 'category')}</h3>
          <p>{model.meta.join(' · ')}</p>
        </section>{/if}
    </aside>
  </div>
</div>

<style>
  .project-cover {
    object-fit: contain;
  }
</style>
