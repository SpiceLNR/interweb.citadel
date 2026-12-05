<script lang="ts">
  import Treasury from '#lib/features/Treasury.svelte';
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>

<Treasury {...data} />
