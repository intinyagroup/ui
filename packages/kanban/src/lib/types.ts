export type KanbanLabel = {
  text: string;
  color: string;
};

export type KanbanColumn = {
  id: string;
  title: string;
  color?: string;
  wipLimit?: number;
};

export type KanbanCard = {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  tags?: string[];
  labels?: KanbanLabel[];
  priority?: "low" | "medium" | "high";
  assignee?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public card type; consumers legitimately attach arbitrary domain fields read by card snippets
  [key: string]: any;
};
