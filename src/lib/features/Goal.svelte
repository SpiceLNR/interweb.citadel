<script lang="ts">
  import FundingProgress from '../components/FundingProgress.svelte';
  import type { goalDetail } from '../server/repositories/financial.ts';
  import type { Locale } from '../types/locale.ts';
  import { route } from '../i18n/paths.ts';
  import { ui } from '../i18n/ui.ts';
  import { date, amount } from '../i18n/content.ts';
  import Rows from '../components/Rows.svelte';
  let { l, g }: { l: Locale; g: NonNullable<ReturnType<typeof goalDetail>> } =
    $props();
  const totals = ['receipts', 'expenses', 'balance', 'remaining'] as const;
</script>

<svelte:head><title>{g.title} · {ui(l, 'treasury')}</title></svelte:head>
<div class="wrap page">
  <div class="crumb">
    <a href={route(l, '/treasury/')}>{ui(l, 'treasury')}</a> / {g.title}
  </div>
  <div class="page-heading">
    <h1>{g.title}</h1>
    <p>{g.purpose}</p>
    <a class="text-link" href={route(l, g.owner.path)}>{g.owner.title}</a>
  </div>
  <p>
    {ui(l, 'opened')} · {date(g.created, l)}
    {#if g.closed}
      · {ui(l, 'closed')} {date(g.closed, l)}{/if}
  </p>
  {#if g.report.known}<FundingProgress
      {l}
      received={g.report.receipts}
      target={g.target}
      currency={g.currency}
    />{:else}<h2>{ui(l, 'target')} · {amount(g.target, g.currency, l)}</h2>
    <p>{ui(l, 'no_finance')}</p>{/if}
  {#if g.reported}<p>{ui(l, 'as_of')} · {date(g.reported, l)}</p>{/if}
  {#each g.links as a}<a class="btn ghost" href={a.url}>
      {a.label}
    </a>{/each}
  {#if g.report.known || g.report.rows.length}<details class="sub">
      <summary>{ui(l, 'use_of_funds')}</summary>
      {#if g.report.known}<dl class="money">
          {#each totals as k}<div>
              <dt>{ui(l, k)}</dt>
              <dd>{amount(g.report[k], g.currency, l)}</dd>
            </div>{/each}
        </dl>{/if}
      {#if g.report.rows.length}<section class="sub">
          <h2>{ui(l, 'ledger')}</h2>
          {#each g.report.rows as r}<div class="note">
              <small>{date(r.date, l)}</small><strong>
                {ui(l, r.type)} · {amount(r.amount, g.currency, l)}
              </strong>
              <p>{r.purpose} · {ui(l, r.verification)} · {ui(l, r.origin)}</p>
            </div>{/each}
        </section>{/if}
    </details>{/if}{#if g.history.length}<h2>{ui(l, 'history')}</h2>
    {#each g.history as h}<p>
        {date(h.date, l)} · {h.text}
      </p>{/each}{/if}{#if g.related.length}<h2>{ui(l, 'goals')}</h2>
    <Rows {l} items={g.related} />{/if}
</div>
