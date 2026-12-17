<script lang="ts">
  import { Drama } from '@lucide/svelte';
  let { src, size }: { src?: string; size: number } = $props();
</script>

<span
  class="portrait"
  class:compact={size < 40}
  aria-hidden="true"
  style:width={size + 'px'}
>
  {#if src}
    <img {src} alt="" width={size} height={size} />
  {:else}
    <Drama size={size / 2} strokeWidth={1.5} />
  {/if}
</span>

<style>
  .portrait {
    display: inline-grid;
    place-items: center;
    vertical-align: middle;
    aspect-ratio: 1;
    border-radius: 50%;
    overflow: hidden;
    border: 1px solid #baa6d6;
    outline: 1px solid #9075ae;
    outline-offset: 3px;
    color: #e4d6f6;
    background: radial-gradient(
      circle at 40% 22%,
      #513b66,
      #251b33 62%,
      #14101e
    );
    box-shadow:
      inset 0 0 0 3px #16121d80,
      0 0 18px #8550bd33;
    margin: 4px 0.65rem 7px 4px;
  }
  .compact {
    flex: none;
    margin: 4px;
  }
  /* The original office portrait is a landscape image with the face at the top. */
  img[src$='/media/vp-murmytka.webp'] {
    transform: scale(1.5);
    transform-origin: 54% top;
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    min-height: 0;
  }
</style>
