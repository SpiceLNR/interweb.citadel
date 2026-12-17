<script lang="ts">
  import type {
    goals,
    supportOptions,
  } from '../server/repositories/financial.ts';
  import type { Locale } from '../types/locale.ts';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import { SvelteURL } from 'svelte/reactivity';
  import { Landmark, BookOpen } from '@lucide/svelte';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import Rows from '../components/Rows.svelte';
  let {
    l,
    records,
    hasThanks,
    support,
  }: {
    l: Locale;
    hasThanks: boolean;
    records: ReturnType<typeof goals>;
    support: ReturnType<typeof supportOptions>;
  } = $props();
  const levels = [
    ['all', 'all'],
    ['person', 'authors'],
    ['project', 'projects'],
    ['studio', 'studio_filter'],
  ] as const;
  let ready = $state(false);
  onMount(() => {
    ready = true;
  });
  let scope = $derived(
    ready
      ? (page.shallow?.url ?? page.url).searchParams.get('scope') || 'all'
      : 'all',
  );
  let visible = $derived(
    records
      .filter((x) => scope === 'all' || x.owner.type === scope)
      .map((x) => x.item),
  );
  function select(s: string) {
    const u = new SvelteURL(location.href);
    if (s === 'all') u.searchParams.delete('scope');
    else u.searchParams.set('scope', s);
    void goto(u, { shallow: true });
  }
</script>

<svelte:head><title>{ui(l, 'treasury')} · Interweb Citadel</title></svelte:head>
<div class="wrap page">
  <div class="crumb">
    <a href={route(l)}>{ui(l, 'citadel')}</a> / {ui(l, 'treasury')}
  </div>
  <div class="page-heading">
    <div class="eyebrow"><Landmark size={16} />{ui(l, 'support')}</div>
    <h1>{ui(l, 'treasury')}</h1>
    <p>{ui(l, 'treasury_intro')}</p>
  </div>
  <h2>{ui(l, 'goals')}</h2>
  <div class="tabs">
    {#each levels as [id, k]}<button
        aria-pressed={scope === id}
        onclick={() => select(id)}
      >
        {ui(l, k)}
      </button>{/each}
  </div>
  {#if visible.length}<Rows {l} items={visible} />{:else}<div class="empty">
      <BookOpen size={32} />
      <h2>{ui(l, 'no_finance')}</h2>
      <p>{ui(l, 'no_finance_desc')}</p>
    </div>{/if}
  {#if support.platforms.length || support.authors.length}
    <section id="support" class="treasury-support plate-frame side-panel">
      <h2>{ui(l, 'treasury_direct_support')}</h2>
      <p class="support-note">{ui(l, 'treasury_direct_note')}</p>
      <div class="support-grid">
        {#if support.platforms.length}
          <div>
            <h3>{ui(l, 'support')}</h3>
            <div class="support-links">
              {#each support.platforms as platform}
                <a class="btn ghost" href={platform.url}>{platform.title}</a>
              {/each}
            </div>
          </div>
        {/if}
        {#if support.authors.length}
          <div>
            <h3>{ui(l, 'support_authors')}</h3>
            <div class="support-people">
              {#each support.authors as author}
                <div class="support-person">
                  <a class="text-link" href={route(l, author.path)}>
                    {author.title}
                  </a>
                  <a class="btn ghost" href={author.url}>
                    {ui(l, 'support_short')}
                  </a>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    </section>
  {/if}
  {#if hasThanks}
    <a class="btn ghost" style="margin-top:1.5rem" href={route(l, '/thanks/')}>
      {ui(l, 'thanks')} →
    </a>
  {/if}
</div>

<style>
  .treasury-support {
    margin-top: 28px;
  }
  .support-note {
    color: var(--soft);
    margin-block: 8px 18px;
  }
  .support-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 18px 36px;
  }
  @media (max-width: 650px) {
    .support-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .support-links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }
  .support-people {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }
  .support-person {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    align-items: center;
    justify-content: space-between;
    border: 1px solid var(--line);
    padding: 8px 10px;
    min-width: min(220px, 100%);
  }
</style>
