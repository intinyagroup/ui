# Kanban

Enable `resizable` on KanbanBoard and bind `widths` to store pixel widths by column ID. Drag the separator, use arrow keys with optional Shift, or double click or press Home to reset.

For custom boards import `LaneResize` and `moveCard` from `@intinyagroup/kanban/interactions`. Put the resize button in a positioned column. The host owns widths and handles onresize and onreset. Mount the moveCard action on a focusable grip inside a data-card-id element, under data-lane-id and data-kanban-board containers. Allow touch dragging by setting touch-action to none on the grip. Use Space to lift, arrows to position, Enter to commit and Escape to cancel. The host validates and persists moves using the target lane and optional before card ID.
