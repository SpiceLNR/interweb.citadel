<script lang="ts">
  import Detail from '#lib/features/Detail.svelte';
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>

<Detail {...data} />
