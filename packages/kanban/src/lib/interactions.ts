export { default as LaneResize } from "./components/LaneResize.svelte";

export type CardDrop = { lane: string; before?: string };
export type CardOptions = {
  id: string;
  disabled?: boolean;
  move: (target: CardDrop) => void;
  announce?: (message: string) => void;
};

// Attach to the card or a dedicated grip. Hosts own authorization, state and persistence.
export function moveCard(node: HTMLElement, options: CardOptions) {
  let start: { id: number; x: number; y: number } | undefined;
  let target: CardDrop | undefined;
  let hovered: HTMLElement | undefined;
  let active = false,
    suppress = false;
  let hold: ReturnType<typeof setTimeout> | undefined;
  const board = () => node.closest<HTMLElement>("[data-kanban-board]");
  const cards = (lane: HTMLElement) =>
    Array.from(lane.querySelectorAll<HTMLElement>("[data-card-id]")).filter(
      (c) => c.dataset.cardId !== options.id,
    );
  function reset() {
    clearTimeout(hold);
    if (start && node.hasPointerCapture(start.id))
      node.releasePointerCapture(start.id);
    start = undefined;
    target = undefined;
    active = false;
    delete node.dataset.moving;
    if (hovered) delete hovered.dataset.drop;
    hovered = undefined;
  }
  function point(lane?: HTMLElement | null, before?: HTMLElement) {
    if (hovered) delete hovered.dataset.drop;
    hovered = before ?? lane ?? undefined;
    if (hovered) hovered.dataset.drop = before ? "before" : "end";
    target = lane?.dataset.laneId
      ? { lane: lane.dataset.laneId, before: before?.dataset.cardId }
      : undefined;
  }
  function lift() {
    active = true;
    node.dataset.moving = "true";
    options.announce?.(
      "Moving card. Use arrows, Enter to drop, Escape to cancel.",
    );
  }
  function commit() {
    const drop = target;
    reset();
    if (drop && !options.disabled) options.move(drop);
  }
  function down(e: PointerEvent) {
    if (options.disabled || e.button !== 0 || !e.isPrimary || active) return;
    suppress = false;
    start = { id: e.pointerId, x: e.clientX, y: e.clientY };
    node.setPointerCapture(e.pointerId);
    if (e.pointerType === "touch") hold = setTimeout(lift, 260);
  }
  function move(e: PointerEvent) {
    if (!start || start.id !== e.pointerId) return;
    if (!active) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
      if (e.pointerType === "touch") {
        reset();
        return;
      }
      lift();
    }
    const root = board();
    if (!root) return;
    const r = root.getBoundingClientRect();
    if (e.clientX < r.left + 32) root.scrollLeft -= 16;
    if (e.clientX > r.right - 32) root.scrollLeft += 16;
    const lane = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-lane-id]");
    if (!lane || !root.contains(lane)) return point();
    point(
      lane,
      cards(lane).find((c) => {
        const b = c.getBoundingClientRect();
        return e.clientY < b.top + b.height / 2;
      }),
    );
  }
  function up(e: PointerEvent) {
    if (start?.id !== e.pointerId) return;
    suppress = active;
    commit();
  }
  function click(e: MouseEvent) {
    if (suppress) {
      e.stopImmediatePropagation();
      e.preventDefault();
      suppress = false;
    }
  }
  function key(e: KeyboardEvent) {
    if (options.disabled || start || e.repeat) return;
    if (!active && e.key !== " ") return;
    const lanes = Array.from(
      board()?.querySelectorAll<HTMLElement>("[data-lane-id]") ?? [],
    );
    const i = lanes.findIndex((l) =>
      active ? l.dataset.laneId === target?.lane : l.contains(node),
    );
    if (i < 0) return;
    const lane = lanes[i];
    if (!active) {
      lift();
      const current = node.closest<HTMLElement>("[data-card-id]");
      point(
        lane,
        cards(lane).find(
          (c) =>
            current &&
            !!(
              current.compareDocumentPosition(c) &
              Node.DOCUMENT_POSITION_FOLLOWING
            ),
        ),
      );
    } else if (e.key === "Escape" || e.key === "Tab") {
      reset();
      if (e.key === "Tab") return;
    } else if (e.key === "Enter" || e.key === " ") commit();
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const next = lanes[i + (e.key === "ArrowLeft" ? -1 : 1)];
      if (next) point(next);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const list = cards(lane);
      const j = target?.before
        ? list.findIndex((c) => c.dataset.cardId === target?.before)
        : list.length;
      point(lane, list[Math.max(0, j + (e.key === "ArrowDown" ? 1 : -1))]);
    } else return;
    if (active && target) {
      hovered?.scrollIntoView({ block: "nearest", inline: "nearest" });
      options.announce?.(
        target.lane +
          " · " +
          (target.before ? "before " + hovered?.innerText : "end"),
      );
    }
    e.preventDefault();
    e.stopPropagation();
  }
  const abort = new AbortController();
  const params = { signal: abort.signal };
  node.addEventListener("pointerdown", down, params);
  node.addEventListener("pointermove", move, params);
  node.addEventListener("pointerup", up, params);
  node.addEventListener("pointercancel", reset, params);
  node.addEventListener("lostpointercapture", reset, params);
  node.addEventListener("keydown", key, params);
  node.addEventListener("click", click, { ...params, capture: true });
  window.addEventListener("blur", reset, params);
  return {
    update(next: CardOptions) {
      if (next.disabled || options.id !== next.id) reset();
      options = next;
    },
    destroy() {
      abort.abort();
      reset();
    },
  };
}
