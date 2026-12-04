<script lang="ts">
  import Goal from '#lib/features/Goal.svelte';
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>

<Goal {...data} />
