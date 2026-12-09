<script lang="ts">
  import { cn, type WithElementRef } from "../../utils.js";
  import type { HTMLInputAttributes } from "svelte/elements";

  type Props = WithElementRef<Omit<HTMLInputAttributes, "type">> & {
    indeterminate?: boolean;
  };

  let {
    ref = $bindable(null),
    checked = $bindable(),
    indeterminate = $bindable(false),
    class: className,
    ...props
  }: Props = $props();
</script>

<input
  {...props}
  type="checkbox"
  data-slot="native-checkbox"
  class={cn(
    "size-4 shrink-0 cursor-pointer disabled:cursor-not-allowed",
    className,
  )}
  bind:this={ref}
  bind:checked
  bind:indeterminate
/>

<style>
  input {
    accent-color: var(--ui-primary, auto);
  }

  input:focus-visible {
    outline: 2px solid var(--ui-ring, Highlight);
    outline-offset: 2px;
  }
</style>
