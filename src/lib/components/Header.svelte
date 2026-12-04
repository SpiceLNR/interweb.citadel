<script lang="ts">
  import { Dialog, DropdownMenu } from 'bits-ui';
  import { Search, Menu, Globe, ChevronDown, X } from '@lucide/svelte';
  import { page } from '$app/state';
  import { afterNavigate } from '$app/navigation';
  import { onMount } from 'svelte';
  import { asset, route, changeLanguage } from '../i18n/paths.ts';
  import { locales, type Locale } from '../types/locale.ts';
  import { ui } from '../i18n/ui.ts';
  let { l }: { l: Locale } = $props();
  const nav = [
    ['citadel', '/'],
    ['chronicle', '/chronicle/'],
    ['projects', '/projects/'],
    ['network', '/network/'],
    ['treasury', '/treasury/'],
    ['archives', '/archives/'],
  ] as const;
  const names = { en: 'English', ru: 'Русский', uk: 'Українська' };
  let menu = $state(false),
    langMenu = $state(false),
    ready = $state(false);
  onMount(() => {
    ready = true;
  });
  afterNavigate(() => {
    menu = false;
    langMenu = false;
  });
  let current = $derived(page.shallow?.url ?? page.url);
  let suffix = $derived(ready ? current.search + current.hash : '');
  const active = (p: string) =>
    p === '/'
      ? page.url.pathname === route(l)
      : page.url.pathname.startsWith(route(l, p));
</script>

<header id="top" class="mast">
  <div class="wrap navinner">
    <a class="brand" href={route(l)} aria-label="Interweb Citadel">
      <img
        width="36"
        height="36"
        alt=""
        src={asset('media/interweb.webp')}
      /><span>INTERWEB</span>
    </a>
    <nav class="desktop-nav" aria-label={ui(l, 'navigation')}>
      {#each nav as [k, p]}<a
          href={route(l, p)}
          class:current={active(p)}
          aria-current={active(p) ? 'page' : undefined}
        >
          {ui(l, k)}
        </a>{/each}
    </nav>
    <div class="tools">
      <a
        class="icon searchlink"
        aria-label={ui(l, 'search')}
        href={route(l, '/archives/') + '#search'}
      >
        <Search size={18} />
      </a><DropdownMenu.Root bind:open={langMenu}>
        <DropdownMenu.Trigger class="language" aria-label={ui(l, 'language')}>
          <Globe size={16} />{l.toUpperCase()}<ChevronDown size={13} />
        </DropdownMenu.Trigger><DropdownMenu.Portal>
          <DropdownMenu.Content class="dropdown" align="end" sideOffset={8}>
            {#each locales as next}<DropdownMenu.Item>
                {#snippet child({ props })}<a
                    {...props}
                    href={changeLanguage(current.pathname, next) + suffix}
                    lang={next}
                    hreflang={next}
                  >
                    {names[next]}
                  </a>{/snippet}
              </DropdownMenu.Item>{/each}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <Dialog.Root bind:open={menu}>
        <Dialog.Trigger class="icon mobile-menu" aria-label={ui(l, 'menu')}>
          <Menu />
        </Dialog.Trigger><Dialog.Portal>
          <Dialog.Overlay class="overlay" /><Dialog.Content class="drawer">
            <div class="flex items-center justify-between">
              <Dialog.Title>{ui(l, 'menu')}</Dialog.Title><Dialog.Close
                class="icon"
                aria-label={ui(l, 'close')}
              >
                <X />
              </Dialog.Close>
            </div>
            <nav>
              {#each nav as [k, p]}<a
                  href={route(l, p)}
                  onclick={() => (menu = false)}
                >
                  {ui(l, k)}
                </a>{/each}
            </nav>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  </div>
</header>
