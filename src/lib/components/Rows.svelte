<script lang="ts">
  import FundingProgress from './FundingProgress.svelte';
  import type { Card } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import { route } from '../i18n/paths.ts';
  import { date } from '../i18n/content.ts';
  import { ui } from '../i18n/ui.ts';
  import { ChevronRight } from '@lucide/svelte';
  let { items, l }: { items: Card[]; l: Locale } = $props();
</script>

<div class="rows">
  {#each items as r (r.path)}<a class="record-row" href={route(l, r.path)}>
      <div>
        <small>{r.date ? date(r.date, l) : r.badge}</small><strong
          lang={r.lang}
        >
          {r.title}
        </strong>
        {#if r.funding}<FundingProgress {l} {...r.funding} />{/if}
      </div>
      <span class="end">
        {#if r.demo}<span class="demo">{ui(l, 'demo')}</span>{/if}<ChevronRight
          size={15}
        />
      </span>
    </a>{/each}
</div>
