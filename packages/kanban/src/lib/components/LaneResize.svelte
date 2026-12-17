<script lang="ts">
  let {
    label,
    width,
    min = 220,
    max = 700,
    onresize,
    onreset,
  }: {
    label: string;
    width?: number;
    min?: number;
    max?: number;
    onresize: (width: number) => void;
    onreset: () => void;
  } = $props();
  let start = $state<{ id: number; x: number; size: number }>();
  let grip: HTMLButtonElement;
  const size = () => width ?? grip.parentElement!.getBoundingClientRect().width;
  function resize(n: number) {
    onresize(Math.max(min, Math.min(max, Math.round(n))));
  }
  function down(e: PointerEvent) {
    if (e.button !== 0 || start) return;
    e.stopPropagation();
    grip.setPointerCapture(e.pointerId);
    start = { id: e.pointerId, x: e.clientX, size: size() };
  }
  function key(e: KeyboardEvent) {
    if (e.key === "Home") onreset();
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      resize(
        size() + (e.key === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 40 : 10),
      );
    else return;
    e.stopPropagation();
    e.preventDefault();
  }
</script>

<button
  bind:this={grip}
  type="button"
  aria-label={label}
  title={label}
  aria-keyshortcuts="ArrowLeft ArrowRight Home"
  class:active={!!start}
  onpointerdown={down}
  onkeydown={key}
  onpointermove={(e) => {
    if (start?.id === e.pointerId) resize(start.size + e.clientX - start.x);
  }}
  onlostpointercapture={() => (start = undefined)}
  onclick={(e) => {
    e.stopPropagation();
    if (e.detail === 0) onreset();
  }}
  ondblclick={(e) => {
    e.stopPropagation();
    onreset();
  }}
></button>

<style>
  button {
    position: absolute;
    inset: 0 -6px 0 auto;
    z-index: 4;
    display: block;
    width: 14px;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--accent, var(--ui-primary, #2563eb));
    cursor: col-resize;
    touch-action: none;
  }
  button::after {
    content: "";
    display: block;
    width: 3px;
    height: 100%;
    margin: auto;
    border-radius: 3px;
    background: currentColor;
    opacity: 0.08;
  }
  button:hover::after,
  button.active::after,
  button:focus-visible::after {
    opacity: 1;
  }
  @media (pointer: coarse) {
    button {
      width: 24px;
      right: -9px;
    }
  }
</style>
