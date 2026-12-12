<script lang="ts">
  import type { Locale } from '../types/locale.ts';
  import type { Platform } from '../types/views.ts';
  import { date } from '../i18n/content.ts';
  import { ui, type Key } from '../i18n/ui.ts';
  import { route } from '../i18n/paths.ts';
  import { Globe } from '@lucide/svelte';
  let {
    items,
    l,
    heading = 'platforms',
  }: { items: Platform[]; l: Locale; heading?: Key } = $props();
</script>

{#if items.length}<section class="sub">
    <h2>{ui(l, heading)}</h2>
    {#each items as p}<div class="plate">
        <Globe size={20} />
        <div>
          <strong>
            {#if p.url}<a href={p.url}>{p.name}</a>{:else}{p.name}{/if}
          </strong>
          {#if p.demo}<span class="demo">{ui(l, 'demo')}</span>{/if}
          <p>
            {ui(l, 'owner')} ·
            <a class="text-link" href={route(l, p.owner.path)}>
              {p.owner.title}
            </a>
            {#if p.opened}· {ui(l, 'opened')} {date(p.opened, l)}{/if}
            {#if p.closed}· {ui(l, 'closed')} {date(p.closed, l)}{/if}
          </p>
        </div>
      </div>{/each}
  </section>{/if}
