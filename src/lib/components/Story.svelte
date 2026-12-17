<script lang="ts">
  import type { Card } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import { date } from '../i18n/content.ts';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import { Clock3 } from '@lucide/svelte';
  let { item, l }: { item: Card; l: Locale } = $props();
</script>

<a class={'story plate-frame ' + item.direction} href={route(l, item.path)}>
  {#if item.image}<div class="cover">
      {#if item.image.src.endsWith('/media/hydra.webp')}
        {@const wide = item.image.src}
        {@const compact = wide.replace('hydra.webp', 'hydra-card.webp')}
        <picture>
          <source
            media="(min-width: 571px) and (prefers-reduced-motion: no-preference)"
            srcset={compact.replace('.webp', '.gif')}
          />
          <source media="(min-width: 571px)" srcset={compact} />
          <source
            media="(prefers-reduced-motion: no-preference)"
            srcset={wide.replace('.webp', '.gif')}
          />
          <img
            class="player-banner"
            src={wide}
            alt={item.image.alt}
            loading="lazy"
          />
        </picture>
      {:else}
        <img src={item.image.src} alt={item.image.alt} loading="lazy" />
      {/if}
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

<style>
  .cover img.player-banner {
    object-fit: contain;
    background: #080d0a;
  }
</style>
