<script lang="ts">
  import { Input } from "../input/index.js";
  import { cn, type WithElementRef } from "../../utils.js";
  import type { HTMLInputAttributes } from "svelte/elements";

  type Props = WithElementRef<Omit<HTMLInputAttributes, "type" | "value">> & {
    files?: FileList;
  };

  let {
    ref = $bindable(null),
    files = $bindable(),
    class: className,
    ...props
  }: Props = $props();
</script>

<Input
  {...props}
  type="file"
  bind:ref
  bind:files
  data-slot="file-input"
  class={cn(
    "h-auto min-h-9 cursor-pointer bg-background file:mr-2 file:cursor-pointer file:rounded-md file:bg-muted file:px-2 disabled:cursor-not-allowed",
    className,
  )}
/>
