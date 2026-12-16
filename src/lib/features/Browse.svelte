<script lang="ts">
  import PersonaAvatar from '../components/PersonaAvatar.svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import { SvelteURL } from 'svelte/reactivity';
  import {
    Search,
    BookOpen,
    SlidersHorizontal,
    ChevronDown,
    Users,
    Drama,
    Info,
    Archive,
  } from '@lucide/svelte';
  import { ui, type Key } from '../i18n/ui.ts';
  import { route } from '../i18n/paths.ts';
  import type { List, Facet } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import { filtered } from './filter.ts';
  import Story from '../components/Story.svelte';
  import ArchiveTimeline from '../components/ArchiveTimeline.svelte';
  import Platforms from '../components/Platforms.svelte';
  let { l, model }: { l: Locale; model: List } = $props();
  let ready = $state(false),
    expanded = $state(false);
  let input: HTMLInputElement;
  onMount(() => {
    ready = true;
    if (location.hash === '#search') input?.focus();
  });
  let params = $derived(
    new URLSearchParams(ready ? (page.shallow?.url ?? page.url).search : ''),
  );
  const group = $derived(
    model.section === 'network' ? params.get('group') : null,
  );
  let items = $derived(
    filtered(model.items, params).filter((item) => {
      if (group === 'masquerade') return item.persona;
      if (group === 'authors') return !item.persona;
      return true;
    }),
  );
  let fields = $derived(
    Object.keys(model.options).filter((k) =>
      model.section === 'archives'
        ? k !== 'archive_type' && model.options[k as Facet]?.length
        : k !== 'direction',
    ) as Facet[],
  );
  let current = $derived(
    [...params].filter(
      ([k, v]) =>
        v &&
        [
          'project',
          'direction',
          'author',
          'kind',
          'platform',
          'tag',
          'year',
          'role',
          'archive_type',
          'q',
          'from',
          'to',
        ].includes(k),
    ),
  );
  function change(k: string, v: string) {
    const url = new SvelteURL(location.href);
    if (k === 'group') url.searchParams.delete('role');
    if (k === 'role' && v) url.searchParams.delete('group');
    if (v) url.searchParams.set(k, v);
    else url.searchParams.delete(k);
    void goto(url, { shallow: true, replace: k === 'q' });
  }
  function reset() {
    const url = new SvelteURL(location.href);
    url.search = '';
    void goto(url, { shallow: true });
  }
  const intros: Partial<Record<List['section'], Key>> = {
    chronicle: 'chronicle_intro',
    projects: 'projects_intro',
    network: 'network_intro',
    archives: 'archives_intro',
  };
</script>

<svelte:head>
  <title>{ui(l, model.section)} · Interweb Citadel</title>
</svelte:head>
<div class="wrap page">
  <div class="crumb">
    <a href={route(l)}>{ui(l, 'citadel')}</a> / {ui(l, model.section)}
  </div>
  <div class="page-heading">
    <h1>{ui(l, model.section)}</h1>
    <p>{ui(l, intros[model.section]!)}</p>
  </div>
  {#if model.section === 'network'}
    <div class="tabs community-tabs" role="group" aria-label={ui(l, 'network')}>
      <button aria-pressed={!group} onclick={() => change('group', '')}>
        {ui(l, 'all')}
      </button>
      <button
        aria-pressed={group === 'authors'}
        onclick={() => change('group', 'authors')}
      >
        <Users size={18} />{ui(l, 'authors')}
      </button>
      <button
        aria-pressed={group === 'masquerade'}
        onclick={() => change('group', 'masquerade')}
      >
        <Drama size={18} />{ui(l, 'masquerade')}
      </button>
    </div>
  {/if}
  <div class="browse-bar">
    <label class="searchbox" id="search">
      <Search size={17} /><input
        type="search"
        bind:this={input}
        value={params.get('q') || ''}
        aria-label={ui(l, 'search')}
        placeholder={ui(
          l,
          model.section === 'network'
            ? 'network_search_hint'
            : model.section === 'archives'
              ? 'archive_search_hint'
              : 'search_hint',
        )}
        oninput={(e) => change('q', e.currentTarget.value)}
      />
    </label>{#if fields.length || model.section === 'chronicle' || model.section === 'archives'}<button
        class="btn ghost"
        aria-expanded={expanded}
        onclick={() => (expanded = !expanded)}
      >
        <SlidersHorizontal size={16} />{ui(l, 'filters')}<ChevronDown
          size={14}
        />
      </button>{/if}
  </div>
  {#if model.section === 'archives' && model.options.archive_type?.length}
    <div class="tabs" role="group" aria-label={ui(l, 'archive_type')}>
      <button
        aria-pressed={!params.get('archive_type')}
        onclick={() => change('archive_type', '')}
      >
        {ui(l, 'all')}
      </button>
      {#each model.options.archive_type as opt}
        <button
          aria-pressed={params.get('archive_type') === opt.id}
          onclick={() => change('archive_type', opt.id)}
        >
          {opt.title}
        </button>
      {/each}
    </div>
  {:else if model.section !== 'archives' && model.options.direction?.length}<div
      class="tabs"
    >
      <button
        aria-pressed={!params.get('direction')}
        onclick={() => change('direction', '')}
      >
        {ui(l, 'all')}
      </button>{#each model.options.direction as opt}<button
          aria-pressed={params.get('direction') === opt.id}
          onclick={() => change('direction', opt.id)}
        >
          {opt.title}
        </button>{/each}
    </div>{/if}
  {#if expanded}<div class="filter-panel">
      {#each fields as k}<label>
          {ui(
            l,
            model.section === 'archives' && k === 'author'
              ? 'archive_person'
              : k,
          )}<select
            value={params.get(k) || ''}
            onchange={(e) => change(k, e.currentTarget.value)}
          >
            <option value="">
              {ui(l, 'all')}
            </option>{#each model.options[k] ?? [] as o}<option value={o.id}>
                {o.title}
              </option>{/each}
          </select>
        </label>{/each}{#if model.section === 'chronicle' || model.section === 'archives'}{#each ['from', 'to'] as k}<label>
            {ui(l, k as Key)}<input
              type="date"
              value={params.get(k) || ''}
              onchange={(e) => change(k, e.currentTarget.value)}
            />
          </label>{/each}{/if}
    </div>{/if}
  {#if current.length}<div class="chips">
      {#each current as [k, v]}<button onclick={() => change(k, '')}>
          {ui(
            l,
            k === 'q'
              ? 'search'
              : model.section === 'archives' && k === 'author'
                ? 'archive_person'
                : (k as Key),
          )} · {model.options[k as Facet]?.find((o) => o.id === v)?.title ?? v} ×
        </button>{/each}<button onclick={reset}>{ui(l, 'reset')}</button>
    </div>{/if}
  <div class="result">
    <span aria-live="polite">
      {ui(l, 'results')} · {items.length}
    </span>{#if items.some((x) => x.demo)}<span>
        <Info size={13} />{ui(l, 'demo_notice')}
      </span>{/if}
  </div>
  {#if model.section === 'chronicle' && !model.items.length && !current.length}
    <div class="empty">
      <BookOpen size={22} />
      <h2>{ui(l, 'chronicle_empty')}</h2>
    </div>
  {:else if model.section === 'archives' && !model.items.length && !current.length}
    <div class="empty">
      <Archive size={22} />
      <h2>{ui(l, 'archive_empty')}</h2>
    </div>
  {:else if group === 'masquerade' && !items.length && !current.length}
    <div class="empty plate-frame stage-empty">
      <Drama size={38} />
      <h2>{ui(l, 'stage_empty')}</h2>
    </div>
  {:else if !items.length}<div class="empty">
      <Search />
      <h2>{ui(l, 'no_match')}</h2>
      <p>{ui(l, 'no_match_desc')}</p>
      <button class="btn ghost" onclick={reset}>{ui(l, 'reset')}</button>
    </div>{:else if model.section === 'archives'}<ArchiveTimeline
      {l}
      {items}
    />{:else if model.section === 'network'}<div class="card-grid">
      {#each items as p}<a
          class="person plate-frame"
          class:virtual={p.persona}
          href={route(l, p.path)}
        >
          {#if p.persona}<PersonaAvatar
              src={p.avatar}
              size={64}
            />{:else if p.avatar}<img
              class="avatar"
              src={p.avatar}
              width="64"
              height="64"
              alt=""
            />{:else}<Users
              size={25}
            />{/if}{#if !p.persona || p.archived || p.demo}<small>
              {p.badge}
              {#if p.demo}<span class="demo">{ui(l, 'demo')}</span>{/if}
            </small>{/if}
          <h2 lang={p.lang}>{p.title}</h2>
          <p lang={p.lang}>{p.summary}</p>
          {#if p.directionLabels?.length}<div class="person-directions">
              {#each p.directionLabels as d}<span
                  class={'direction-chip ' + d.id}
                >
                  {d.title}
                </span>{/each}
            </div>{/if}
        </a>{/each}
    </div>{:else}<div class="card-grid">
      {#each items as item}<Story {l} {item} />{/each}
    </div>{/if}<Platforms
    {l}
    items={model.platforms}
    heading={model.section === 'network' ? 'official_channels' : 'platforms'}
  />
</div>

<style>
  .community-tabs {
    flex-wrap: wrap;
    margin-bottom: 1rem;
  }
  .community-tabs button {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }
  .stage-empty,
  .virtual {
    background:
      radial-gradient(ellipse at 50% 0%, #43295766, transparent 78%), #15131c;
    color: #d7c3ec;
  }
  .stage-empty h2 {
    margin: 0.65rem 0 0;
  }

  .person-directions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 12px;
  }
  .direction-chip {
    color: var(--accent, var(--lav));
    border: 1px solid var(--line);
    padding: 3px 8px;
    font-size: 0.8rem;
  }
</style>
