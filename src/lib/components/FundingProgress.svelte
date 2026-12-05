<script lang="ts">
  import { amount } from '../i18n/content.ts';
  import { ui } from '../i18n/ui.ts';
  import type { Locale } from '../types/locale.ts';

  let {
    received,
    target,
    currency,
    l,
  }: { received: number; target: number; currency: string; l: Locale } =
    $props();
  let percent = $derived(
    new Intl.NumberFormat(l, {
      style: 'percent',
      maximumFractionDigits: 1,
    }).format(received / target),
  );
</script>

<div class="funding-progress">
  <span>
    {ui(l, 'raised')}
    {amount(received, currency, l)}
    {ui(l, 'out_of')}
    {amount(target, currency, l)} · {percent}
  </span>
  <progress
    aria-label={ui(l, 'receipts')}
    max={target}
    value={Math.min(received, target)}
  >
    {percent}
  </progress>
</div>

<style>
  .funding-progress {
    display: grid;
    gap: 0.3rem;
    margin-block: 0.6rem;
    font-size: 0.9rem;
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
