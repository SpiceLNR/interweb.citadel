<script lang="ts">
  import '../lib/styles/site.css';
  import '@fontsource/pt-serif/latin-400.css';
  import '@fontsource/cormorant-garamond/latin-500.css';
  import '@fontsource/cormorant-garamond/cyrillic-500.css';
  import '@fontsource/pt-serif/cyrillic-400.css';
  // Currency glyphs (₽, ₴) are in the extended subset, not the basic ones.
  import '@fontsource/source-sans-3/latin-ext-400.css';
  import '@fontsource/source-sans-3/latin-ext-600.css';
  import '@fontsource/source-sans-3/latin-400.css';
  import '@fontsource/source-sans-3/latin-600.css';
  import '@fontsource/source-sans-3/cyrillic-400.css';
  import '@fontsource/source-sans-3/cyrillic-600.css';
  import { page } from '$app/state';
  import { asset, route } from '#lib/i18n/paths.ts';
  import { ui } from '#lib/i18n/ui.ts';
  import { language } from '#lib/types/locale.ts';
  import Header from '#lib/components/Header.svelte';
  import { ChevronUp } from '@lucide/svelte';
  let { children } = $props();
  let l = $derived(language(page.params.lang));
  $effect(() => {
    document.documentElement.lang = l;
    document.documentElement.dataset.hydrated = 'true';
  });
</script>

<svelte:head>
  <link rel="icon" href={asset('media/interweb.webp')} />
</svelte:head><a href="#main" class="skip">{ui(l, 'skip')}</a><Header {l} />
<main id="main">{@render children()}</main>
<footer>
  <div class="wrap footer">
    <a class="brand" href={route(l)}>
      <img
        src={asset('media/interweb.webp')}
        alt=""
        width="30"
        height="30"
      /><span>INTERWEB CITADEL</span>
    </a>
    <div class="footlinks">
      <a href={route(l, '/network/')}>{ui(l, 'network')}</a><a
        href={route(l, '/treasury/')}
      >
        {ui(l, 'treasury')}
      </a><a href="#top">{ui(l, 'back_top')} <ChevronUp size={14} /></a>
    </div>
  </div>
</footer>
