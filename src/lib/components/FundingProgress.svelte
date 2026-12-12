<script lang="ts">
  import { amount, date } from '../i18n/content.ts';
  import { ui } from '../i18n/ui.ts';
  import type { Locale } from '../types/locale.ts';
  import type { Funding } from '../types/views.ts';
  let {
    received,
    target,
    currency,
    source,
    asOf,
    l,
    showRemaining = false,
  }: Funding & { l: Locale; showRemaining?: boolean } = $props();
  let percent = $derived(
    received === undefined
      ? ''
      : new Intl.NumberFormat(l, {
          style: 'percent',
          maximumFractionDigits: 1,
        }).format(received / target),
  );
</script>

<div class="funding-progress">
  {#if received !== undefined}
    <span>
      {ui(l, 'raised')}
      {amount(received, currency, l)}
      {ui(l, 'out_of')}
      {amount(target, currency, l)} · {percent}
    </span>
    <progress
      aria-label={ui(l, 'raised')}
      max={target}
      value={Math.min(received, target)}
    >
      {percent}
    </progress>
    {#if showRemaining}<span>
        {ui(l, 'remaining')} · {amount(
          Math.max(0, target - received),
          currency,
          l,
        )}
      </span>{/if}
    <small class="funding-source">
      {source === 'boosty' ? ui(l, 'funding_boosty') : ui(l, 'funding_ledger')}
      {#if asOf}
        · {ui(l, 'as_of')} {date(asOf, l)}{/if}
    </small>
  {:else}
    <span>{ui(l, 'target')} · {amount(target, currency, l)}</span>
    <small class="funding-source">{ui(l, 'funding_unknown')}</small>
  {/if}
</div>

<style>
  .funding-progress {
    display: grid;
    gap: 0.3rem;
    margin-block: 0.6rem;
    font-size: 0.9rem;
    color: var(--soft);
  }
  .funding-source {
    font-size: 0.8rem;
    color: var(--soft);
  }
  progress {
    width: min(100%, 32rem);
    height: 0.45rem;
    border: 0;
    background: #332c3b;
    color: var(--lav);
    accent-color: var(--lav);
  }
  progress::-webkit-progress-bar {
    background: #332c3b;
  }
  progress::-webkit-progress-value {
    background: var(--lav);
  }
  progress::-moz-progress-bar {
    background: var(--lav);
  }
</style>
