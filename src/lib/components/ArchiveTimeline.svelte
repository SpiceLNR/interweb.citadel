<script lang="ts">
  import type { Card } from '../types/views.ts';
  import type { Locale } from '../types/locale.ts';
  import { date } from '../i18n/content.ts';
  import { route } from '../i18n/paths.ts';
  import { BookOpen, CalendarDays, FolderOpen, Users } from '@lucide/svelte';
  let { items, l }: { items: Card[]; l: Locale } = $props();
  const icons = {
    project: FolderOpen,
    membership: Users,
    event: CalendarDays,
    publication: BookOpen,
  };
  const years = $derived([...new Set(items.map((x) => x.date!.slice(0, 4)))]);
</script>

<div class="timeline">
  {#each years as year (year)}
    <section class="archive-year" aria-labelledby={'year-' + year}>
      <h2 id={'year-' + year}>{year}</h2>
      <ol>
        {#each items.filter((x) => x.date!.slice(0, 4) === year) as item (item.id)}
          {@const Icon =
            icons[item.facets.archive_type?.[0] as keyof typeof icons] ??
            CalendarDays}
          <li>
            <span class="marker" aria-hidden="true"><Icon size={17} /></span>
            <a
              class="archive-record plate-frame {item.direction}"
              href={route(l, item.path)}
            >
              <div class="record-meta">
                <time datetime={item.date}>{date(item.date!, l)}</time>
                <span class="record-type">{item.badge}</span>
              </div>
              <h3 lang={item.lang}>{item.title}</h3>
              {#if item.summary}<p lang={item.lang}>{item.summary}</p>{/if}
            </a>
          </li>
        {/each}
      </ol>
    </section>
  {/each}
</div>

<style>
  .timeline {
    margin-top: 24px;
    max-width: 920px;
  }
  .archive-year + .archive-year {
    margin-top: 30px;
  }
  h2 {
    margin: 0 0 12px;
    color: var(--lav);
    font-size: 1.65rem;
    line-height: 1.2;
  }
  ol {
    list-style: none;
    margin: 0 0 0 17px;
    padding: 0 0 0 24px;
    border-left: 1px solid var(--edge);
  }
  li {
    position: relative;
    margin-bottom: 12px;
  }
  li:last-child {
    margin-bottom: 0;
  }
  .marker {
    position: absolute;
    left: -42px;
    top: 15px;
    width: 34px;
    height: 34px;
    display: grid;
    place-items: center;
    color: var(--lav);
    border: 1px solid var(--edge);
    background: var(--bg);
    border-radius: 50%;
  }
  .archive-record {
    display: block;
    padding: 14px 18px;
    overflow-wrap: anywhere;
  }
  .archive-record:hover {
    border-color: var(--lav);
  }
  .record-meta {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 14px;
    font-size: 0.875rem;
    color: var(--soft);
  }
  .record-type {
    color: var(--lav);
  }
  h3 {
    margin: 5px 0 0;
    font-size: 1.3rem;
    line-height: 1.15;
  }
  p {
    margin: 6px 0 0;
    color: var(--soft);
    line-height: 1.5;
  }
  @media (max-width: 400px) {
    ol {
      margin-left: 12px;
      padding-left: 17px;
    }
    .marker {
      width: 26px;
      height: 26px;
      left: -31px;
    }
    .archive-record {
      padding: 12px;
    }
  }
</style>
