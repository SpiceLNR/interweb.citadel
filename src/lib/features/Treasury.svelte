<script lang="ts">
  import type { goals } from '../server/repositories/financial.ts';
  import type { Locale } from '../types/locale.ts';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import { SvelteURL } from 'svelte/reactivity';
  import { Landmark, BookOpen } from '@lucide/svelte';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import Rows from '../components/Rows.svelte';
  let { l, records }: { l: Locale; records: ReturnType<typeof goals> } =
    $props();
  const levels = [
    ['all', 'all'],
    ['studio', 'studio_scope'],
    ['project', 'project_scope'],
    ['person', 'personal'],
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
</div>
