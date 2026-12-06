<script lang="ts">
  import type { Card } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import { date } from '../i18n/content.ts';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import { Clock3 } from '@lucide/svelte';
  let { item, l }: { item: Card; l: Locale } = $props();
  const chronicle = $derived(item.path.startsWith('/chronicle/'));
</script>

<a
  class={'story ' + item.direction}
  class:chronicle-story={chronicle}
  class:plate-frame={chronicle}
  href={route(l, item.path)}
>
  {#if item.image}<div class="cover" class:publication={chronicle}>
      <img src={item.image.src} alt={item.image.alt} loading="lazy" />
    </div>{/if}
  <div class="story-text">
    <div class="eyebrow card-tag">
      <i></i>{item.badge}{#if item.demo}<span class="demo">
          {ui(l, 'demo')}
        </span>{/if}
    </div>
    {#if item.projectTitles?.length}<p class="story-projects">
        {item.projectTitles.join(' · ')}
      </p>{/if}
    <h3 lang={item.lang}>{item.title}</h3>
    <p lang={item.lang}>{item.summary}</p>
    {#if item.date}<time class="date" datetime={item.date}>
        <Clock3 size={13} />{date(item.date, l)}
      </time>{/if}
  </div>
</a>
