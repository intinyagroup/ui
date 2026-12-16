<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { Editor } from "@tiptap/core";
  import StarterKit from "@tiptap/starter-kit";
  import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
  import { common, createLowlight } from "lowlight";
  import Placeholder from "@tiptap/extension-placeholder";
  import Underline from "@tiptap/extension-underline";
  import TextAlign from "@tiptap/extension-text-align";
  import Link from "@tiptap/extension-link";
  import {
    TextColor,
    CustomImage,
    CustomYoutube,
    SubPage,
    Callout,
  } from "../editor/extensions.js";
  import { compressImage, fileToDataUrl } from "../editor/images.js";
  import {
    readDocument,
    type RichTextContent,
    type RichTextDocument,
  } from "../editor/document.js";
  import Highlight from "@tiptap/extension-highlight";
  import { Table } from "@tiptap/extension-table";
  import TableRow from "@tiptap/extension-table-row";
  import TableCell from "@tiptap/extension-table-cell";
  import TableHeader from "@tiptap/extension-table-header";
  import Typography from "@tiptap/extension-typography";
  import BubbleMenu from "@tiptap/extension-bubble-menu";
  import TaskList from "@tiptap/extension-task-list";
  import TaskItem from "@tiptap/extension-task-item";
  import {
    Bold,
    Italic,
    Underline as UnderlineIcon,
    Strikethrough,
    Highlighter,
    AlignLeft,
    AlignCenter,
    AlignRight,
    AlignJustify,
    List,
    ListOrdered,
    Quote,
    Code,
    Minus,
    Link as LinkIcon,
    Image as ImageIcon,
    Undo,
    Redo,
    Heading1,
    Heading2,
    Heading3,
    TableIcon,
    Plus,
    Trash2,
    Video,
    CheckSquare,
    Info,
    AlertTriangle,
    Sparkles,
    HelpCircle,
    FileText,
    Search,
    Download,
    Unlink,
  } from "lucide-svelte";
  import { Button } from "@intinyagroup/ui/components/button";
  import { Input } from "@intinyagroup/ui/components/input";
  import { Separator } from "@intinyagroup/ui/components/separator";
  import { cn } from "@intinyagroup/ui/utils";

  const lowlight = createLowlight(common);

  let {
    content = "",
    placeholder = "Start writing...",
    editable = true,
    mode = "classic",
    height = 400,
    class: className,
    onUpdate,
    onDocumentChange,
    ariaLabel = "Rich text editor",
    onImageError,
    onImageUpload,
    onOpenSubPage,
    onExportHtml,
    onExportMarkdown,
  }: {
    /** Initial document. Key the component by document ID when switching records. */
    content?: RichTextContent;
    ariaLabel?: string;
    onDocumentChange?: (document: RichTextDocument) => void;
    onImageError?: (error: unknown) => void;
    placeholder?: string;
    editable?: boolean;
    /** Toolbar mode: 'classic' (fixed top toolbar), 'bubble' (Notion-style floating toolbar only), or 'none' */
    mode?: "classic" | "bubble" | "none";
    height?: number;
    class?: string;
    onUpdate?: (html: string) => void;
    /** Called when paste/drop provides an image file. Return a URL to insert. */
    onImageUpload?: (file: File) => Promise<string>;
    onOpenSubPage?: (page: { id: string; title: string }) => void;
    /** Called by HTML export action with current document HTML. */
    onExportHtml?: (html: string) => void;
    /** Called by Markdown export action with best-effort CommonMark output. */
    onExportMarkdown?: (markdown: string) => void;
  } = $props();

  let editorEl: HTMLDivElement | null = null;
  let bubbleMenuEl: HTMLDivElement | null = null;
  let editor = $state.raw<Editor | null>(null);
  let isActive = $state<Record<string, boolean>>({});
  let uploadingCount = $state(0);
  let showFindReplace = $state(false);
  let findQuery = $state("");
  let replaceQuery = $state("");
  let findCount = $state(0);

  // Slash commands state
  let showSlashMenu = $state(false);
  let slashSearch = $state("");
  let slashIndex = $state(0);
  let slashMenuPos = $state({ top: 0, left: 0 });

  let textColor = $state("#1f2937");
  let highlightColor = $state("#fef08a");
  let searchMatches: Array<{ from: number; to: number }> = [];

  const slashCommands = [
    {
      title: "Sub-page",
      desc: "Embed a sub-page inside this page",
      icon: FileText,
      action: () => insertSubPage(),
    },
    {
      title: "Heading 1",
      desc: "Big section heading",
      icon: Heading1,
      action: () => setHeading(1),
    },
    {
      title: "Heading 2",
      desc: "Medium section heading",
      icon: Heading2,
      action: () => setHeading(2),
    },
    {
      title: "Heading 3",
      desc: "Small subsection heading",
      icon: Heading3,
      action: () => setHeading(3),
    },
    {
      title: "To-do list",
      desc: "Track tasks with a checklist",
      icon: CheckSquare,
      action: () => editor?.chain().focus().toggleTaskList().run(),
    },
    {
      title: "Bullet list",
      desc: "Create a bulleted list",
      icon: List,
      action: () => toggleBulletList(),
    },
    {
      title: "Numbered list",
      desc: "Create a numbered list",
      icon: ListOrdered,
      action: () => toggleOrderedList(),
    },
    {
      title: "Quote",
      desc: "Capture a quote or blockquote",
      icon: Quote,
      action: () => toggleBlockquote(),
    },
    {
      title: "Code block",
      desc: "Code snippet with syntax highlight",
      icon: Code,
      action: () => toggleCodeBlock(),
    },
    {
      title: "Callout Info",
      desc: "Informational highlight block",
      icon: Info,
      action: () => insertCallout("info"),
    },
    {
      title: "Callout Warning",
      desc: "Warning or caution block",
      icon: AlertTriangle,
      action: () => insertCallout("warning"),
    },
    {
      title: "Callout Tip",
      desc: "Tip or recommendation block",
      icon: Sparkles,
      action: () => insertCallout("tip"),
    },
    {
      title: "Table",
      desc: "Insert 3x3 table grid",
      icon: TableIcon,
      action: () => insertTable(),
    },
    {
      title: "Divider",
      desc: "Visually divide sections",
      icon: Minus,
      action: () => insertHorizontalRule(),
    },
  ];

  const slashFilteredCommands = $derived(
    slashCommands.filter(
      (c) =>
        c.title.toLowerCase().includes(slashSearch.toLowerCase()) ||
        c.desc.toLowerCase().includes(slashSearch.toLowerCase()),
    ),
  );
  // ---------------------------------------------------------------------------
  // Custom Extensions
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // Image Upload (paste / drop)
  // ---------------------------------------------------------------------------

  async function uploadAndInsertImage(file: File) {
    if (!editor) return;
    uploadingCount++;
    try {
      let src: string;
      if (onImageUpload) {
        const compressed = await compressImage(file);
        src = await onImageUpload(compressed);
      } else {
        // Fallback: inline data URL (no server upload)
        src = await fileToDataUrl(file);
      }
      if (editor?.isEditable && !editor.isDestroyed)
        editor.chain().focus().setImage({ src }).run();
    } catch (error) {
      onImageError?.(error);
    } finally {
      uploadingCount--;
    }
  }

  function handleFiles(files: File[]) {
    for (const file of files) {
      if (file.type.startsWith("image/")) {
        uploadAndInsertImage(file);
      }
    }
  }

  /** SubPage block extension (Page-in-page card) */
  function addYoutube() {
    const url = window.prompt("Enter YouTube URL:");
    if (!url || !editor) return;
    const match = url.match(
      /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/,
    );
    const id = match && match[2].length === 11 ? match[2] : null;
    if (id) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "youtube",
          attrs: { src: `https://www.youtube.com/embed/${id}` },
        })
        .run();
    }
  }

  // ---------------------------------------------------------------------------
  // Toolbar Helpers
  // ---------------------------------------------------------------------------

  function getActiveStates(e: Editor): Record<string, boolean> {
    return {
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      highlight: e.isActive("highlight"),
      textColor: e.isActive("textColor"),
      h1: e.isActive("heading", { level: 1 }),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      blockquote: e.isActive("blockquote"),
      codeBlock: e.isActive("codeBlock"),
      alignLeft: e.isActive({ textAlign: "left" }),
      alignCenter: e.isActive({ textAlign: "center" }),
      alignRight: e.isActive({ textAlign: "right" }),
      alignJustify: e.isActive({ textAlign: "justify" }),
      link: e.isActive("link"),
    };
  }

  function setTextColor(color: string) {
    textColor = color;
    editor?.chain().focus().setMark("textColor", { color }).run();
  }
  function toggleTextColor() {
    if (editor?.isActive("textColor"))
      editor.chain().focus().unsetMark("textColor").run();
    else setTextColor(textColor);
  }
  function toggleHighlight(color = highlightColor) {
    highlightColor = color;
    editor?.chain().focus().toggleHighlight({ color }).run();
  }
  function updateSearchMatches() {
    searchMatches = [];
    if (!editor || !findQuery) {
      findCount = 0;
      return;
    }
    const query = findQuery.toLocaleLowerCase();
    editor.state.doc.descendants((node, pos) => {
      if (!node.isText || !node.text) return;
      let index = 0;
      const text = node.text.toLocaleLowerCase();
      while ((index = text.indexOf(query, index)) !== -1) {
        searchMatches.push({
          from: pos + 1 + index,
          to: pos + 1 + index + query.length,
        });
        index += query.length;
      }
    });
    findCount = searchMatches.length;
  }
  function findNext() {
    updateSearchMatches();
    if (!editor || !searchMatches.length) return;
    const current = editor.state.selection.from;
    const next =
      searchMatches.find((match) => match.from > current) ?? searchMatches[0];
    editor.chain().focus().setTextSelection(next).run();
  }
  function replaceCurrent() {
    if (!editor || !findQuery) return;
    const current = editor.state.selection;
    if (
      current.from !== current.to &&
      editor.state.doc.textBetween(current.from, current.to) === findQuery
    ) {
      editor
        .chain()
        .focus()
        .insertContentAt({ from: current.from, to: current.to }, replaceQuery)
        .run();
    } else findNext();
    updateSearchMatches();
  }
  function replaceAll() {
    updateSearchMatches();
    if (!editor || !searchMatches.length) return;
    const transaction = editor.state.tr;
    for (const match of [...searchMatches].reverse())
      transaction.insertText(replaceQuery, match.from, match.to);
    editor.view.dispatch(transaction);
    updateSearchMatches();
  }
  function markdownFromHtml(html: string) {
    return html
      .replace(/<br\s*\/?>(\n)?/gi, "\n")
      .replace(
        /<h([1-6])>(.*?)<\/h\1>/gi,
        (_m, level, text) => `${"#".repeat(Number(level))} ${text}\n\n`,
      )
      .replace(/<strong>(.*?)<\/strong>/gi, "**$1**")
      .replace(/<em>(.*?)<\/em>/gi, "_$1_")
      .replace(/<u>(.*?)<\/u>/gi, "__$1__")
      .replace(/<s>(.*?)<\/s>/gi, "~~$1~~")
      .replace(/<a[^>]+href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gi, "[$2]($1)")
      .replace(/<li>(.*?)<\/li>/gi, "- $1\n")
      .replace(/<p>(.*?)<\/p>/gi, "$1\n\n")
      .replace(/<hr\s*\/?>(\n)?/gi, "---\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  function downloadText(filename: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
  function exportHtml() {
    if (!editor) return;
    const html = editor.getHTML();
    onExportHtml?.(html);
    downloadText("document.html", html, "text/html;charset=utf-8");
  }
  function exportMarkdown() {
    if (!editor) return;
    const markdown = markdownFromHtml(editor.getHTML());
    onExportMarkdown?.(markdown);
    downloadText("document.md", markdown, "text/markdown;charset=utf-8");
  }
  function toggleBold() {
    editor?.chain().focus().toggleBold().run();
  }
  function toggleItalic() {
    editor?.chain().focus().toggleItalic().run();
  }
  function toggleUnderline() {
    editor?.chain().focus().toggleUnderline().run();
  }
  function toggleStrike() {
    editor?.chain().focus().toggleStrike().run();
  }
  function setHeading(level: 1 | 2 | 3) {
    editor?.chain().focus().toggleHeading({ level }).run();
  }
  function toggleBulletList() {
    editor?.chain().focus().toggleBulletList().run();
  }
  function toggleOrderedList() {
    editor?.chain().focus().toggleOrderedList().run();
  }
  function toggleBlockquote() {
    editor?.chain().focus().toggleBlockquote().run();
  }
  function toggleCodeBlock() {
    editor?.chain().focus().toggleCodeBlock().run();
  }
  function setAlign(align: "left" | "center" | "right" | "justify") {
    editor?.chain().focus().setTextAlign(align).run();
  }
  function setImage() {
    const url = window.prompt("Enter image URL:");
    if (url) editor?.chain().focus().setImage({ src: url }).run();
  }
  function insertHorizontalRule() {
    editor?.chain().focus().setHorizontalRule().run();
  }
  function insertTable() {
    editor
      ?.chain()
      .focus()
      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
      .run();
  }
  function insertCallout(type: "info" | "warning" | "tip") {
    editor
      ?.chain()
      .focus()
      .insertContent({
        type: "callout",
        attrs: { type },
        content: [{ type: "paragraph" }],
      })
      .run();
  }
  function insertSubPage() {
    const title = window.prompt("Enter Sub-page title:") || "Untitled Sub-page";
    editor
      ?.chain()
      .focus()
      .insertContent({
        type: "subpage",
        attrs: { id: `page-${Date.now()}`, title, icon: "📄" },
      })
      .run();
  }

  function executeSlashCommand(cmd: (typeof slashCommands)[0]) {
    if (!editor) return;
    const { from } = editor.state.selection;
    const deleteFrom = from - (slashSearch.length + 1);
    editor
      .chain()
      .focus()
      .deleteRange({ from: Math.max(0, deleteFrom), to: from })
      .run();
    cmd.action();
    showSlashMenu = false;
  }
  function setLink() {
    if (!editor) return;
    if (editor.isActive("link")) {
      const current = editor.getAttributes("link").href || "";
      const url = window.prompt("Edit URL:", current);
      if (url === null) return;
      if (!url.trim()) editor.chain().focus().unsetLink().run();
      else editor.chain().focus().setLink({ href: url.trim() }).run();
      return;
    }
    const url = window.prompt("Enter URL:");
    if (url?.trim()) editor.chain().focus().setLink({ href: url.trim() }).run();
  }
  function addColumnBefore() {
    editor?.chain().focus().addColumnBefore().run();
  }
  function addColumnAfter() {
    editor?.chain().focus().addColumnAfter().run();
  }
  function deleteColumn() {
    editor?.chain().focus().deleteColumn().run();
  }
  function addRowBefore() {
    editor?.chain().focus().addRowBefore().run();
  }
  function addRowAfter() {
    editor?.chain().focus().addRowAfter().run();
  }
  function deleteRow() {
    editor?.chain().focus().deleteRow().run();
  }
  function deleteTable() {
    editor?.chain().focus().deleteTable().run();
  }
  function undo() {
    editor?.chain().focus().undo().run();
  }
  function redo() {
    editor?.chain().focus().redo().run();
  }

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  onMount(() => {
    if (!editorEl) return;

    editor = new Editor({
      element: editorEl,
      extensions: [
        StarterKit.configure({
          codeBlock: false,
          underline: false,
          link: false,
        }),
        CodeBlockLowlight.configure({ lowlight }),
        Placeholder.configure({ placeholder }),
        Underline,
        TextColor,
        TextAlign.configure({ types: ["heading", "paragraph"] }),
        Link.configure({ openOnClick: false }),
        CustomImage.configure({
          inline: false,
          HTMLAttributes: {
            class: "rounded-lg mx-auto block max-w-full h-auto cursor-pointer",
          },
        }),
        Highlight.configure({ multicolor: true }),
        Typography,
        Table.configure({ resizable: true }),
        TableRow,
        TableCell,
        TableHeader,
        BubbleMenu.configure({
          element: bubbleMenuEl!,
          pluginKey: "bubbleMenu",
          shouldShow: ({ editor: e }) =>
            mode !== "none" &&
            e.isEditable &&
            (e.isFocused || !!bubbleMenuEl?.contains(document.activeElement)) &&
            !e.isActive("table") &&
            e.view.state.selection.content().size > 0,
        }),
        CustomYoutube,
        Callout,
        SubPage,
        TaskList,
        TaskItem.configure({ nested: true }),
      ],
      content,
      editable,
      onUpdate: ({ editor: e }) => {
        isActive = getActiveStates(e);
        if (onDocumentChange) {
          const document = readDocument(e);
          onDocumentChange(document);
          onUpdate?.(document.html);
        } else {
          onUpdate?.(e.getHTML());
        }

        // Detect slash command trigger
        const { state } = e;
        const { from } = state.selection;
        const textBefore = state.doc.textBetween(
          Math.max(0, from - 20),
          from,
          "\n",
          "\0",
        );
        const slashMatch = textBefore.match(/\/([a-zA-Z0-9]*)$/);

        if (slashMatch && editable && mode !== "none") {
          slashSearch = slashMatch[1];
          slashIndex = 0;
          try {
            const coords = e.view.coordsAtPos(from);
            const parentRect = editorEl?.parentElement?.getBoundingClientRect();
            if (parentRect) {
              slashMenuPos = {
                top: coords.bottom - parentRect.top + 8,
                left: Math.max(
                  16,
                  Math.min(
                    coords.left - parentRect.left,
                    parentRect.width - 260,
                  ),
                ),
              };
            }
          } catch {
            slashMenuPos = { top: 60, left: 24 };
          }
          showSlashMenu = true;
        } else {
          showSlashMenu = false;
        }
      },
      onSelectionUpdate: ({ editor: e }) => {
        isActive = getActiveStates(e);
      },
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-multiline": "true",
          "aria-label": ariaLabel,
          class:
            "rich-text-content prose prose-sm max-w-none focus:outline-none",
        },
        handleDOMEvents: {
          paste: (_view, event) => {
            if (!editable) return false;
            const items = event.clipboardData?.items;
            if (!items) return false;
            const imageFiles: File[] = [];
            for (let i = 0; i < items.length; i++) {
              if (items[i].type.startsWith("image/")) {
                const file = items[i].getAsFile();
                if (file) imageFiles.push(file);
              }
            }
            if (imageFiles.length) {
              event.preventDefault();
              handleFiles(imageFiles);
              return true;
            }
            return false;
          },
          drop: (_view, event) => {
            if (!editable) return false;
            const files = event.dataTransfer?.files;
            if (!files?.length) return false;
            const imageFiles = Array.from(files).filter((f) =>
              f.type.startsWith("image/"),
            );
            if (imageFiles.length) {
              event.preventDefault();
              handleFiles(imageFiles);
              return true;
            }
            return false;
          },
          click: (_view, event) => {
            const target = (event.target as HTMLElement)?.closest(
              ".subpage-block",
            ) as HTMLElement | null;
            if (target) {
              const id = target.getAttribute("data-page-id") || "";
              const title = target.getAttribute("data-page-title") || "";
              onOpenSubPage?.({ id, title });
              return true;
            }
            return false;
          },
          keydown: (_view, event) => {
            if (showSlashMenu && slashFilteredCommands.length) {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                slashIndex = (slashIndex + 1) % slashFilteredCommands.length;
                return true;
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                slashIndex =
                  (slashIndex - 1 + slashFilteredCommands.length) %
                  slashFilteredCommands.length;
                return true;
              }
              if (event.key === "Enter") {
                event.preventDefault();
                const cmd = slashFilteredCommands[slashIndex];
                if (cmd) executeSlashCommand(cmd);
                return true;
              }
              if (event.key === "Escape") {
                event.preventDefault();
                showSlashMenu = false;
                return true;
              }
            }
            return false;
          },
        },
      },
    });
  });

  $effect(() => {
    if (!editor) return;
    if (editor.isEditable !== editable) editor.setEditable(editable, false);
    editor.view.dom.setAttribute("aria-label", ariaLabel);
    if (!editable || mode === "none") {
      showSlashMenu = false;
      showFindReplace = false;
    }
  });

  onDestroy(() => {
    if (editor) editor.destroy();
  });
</script>

<div
  class={cn(
    "rich-text-editor relative group rounded-xl border border-[var(--ui-border)] bg-[var(--ui-card)] shadow-sm overflow-hidden transition-[border-color,box-shadow] focus-within:border-[var(--ui-ring)] focus-within:ring-2 focus-within:ring-[var(--ui-ring)]/15",
    className,
  )}
>
  <!-- Fixed Top Toolbar (only shown in 'classic' mode) -->
  {#if editable && mode === "classic"}
    <div
      class="rich-text-toolbar sticky top-0 z-20 flex min-h-12 items-center gap-1 overflow-x-auto border-b border-[var(--ui-border)] bg-[var(--ui-card)]/95 px-2.5 py-2 backdrop-blur-md sm:px-3"
      role="toolbar"
      aria-label="Text formatting"
    >
      <div class="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
          onclick={undo}
          title="Undo (Ctrl+Z)"
        >
          <Undo class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
          onclick={redo}
          title="Redo (Ctrl+Y)"
        >
          <Redo class="size-3.5" />
        </Button>
      </div>

      <Separator orientation="vertical" class="h-4 mx-1.5 opacity-60" />

      <div class="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.h1
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={() => setHeading(1)}
          title="Heading 1"
        >
          <Heading1 class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.h2
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={() => setHeading(2)}
          title="Heading 2"
        >
          <Heading2 class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.h3
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={() => setHeading(3)}
          title="Heading 3"
        >
          <Heading3 class="size-3.5" />
        </Button>
      </div>

      <Separator orientation="vertical" class="h-4 mx-1.5 opacity-60" />

      <div class="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.bold
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={toggleBold}
          title="Bold (Ctrl+B)"
        >
          <Bold class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.italic
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={toggleItalic}
          title="Italic (Ctrl+I)"
        >
          <Italic class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.underline
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={toggleUnderline}
          title="Underline (Ctrl+U)"
        >
          <UnderlineIcon class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.strike
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={toggleStrike}
          title="Strikethrough"
        >
          <Strikethrough class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.highlight
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={() => toggleHighlight("#fef08a")}
          title="Highlight text"
        >
          <Highlighter class="size-3.5" />
        </Button>
        <label
          class="relative flex size-7.5 cursor-pointer items-center justify-center rounded-md text-[var(--ui-muted-foreground)] hover:bg-[var(--ui-secondary)] hover:text-[var(--ui-foreground)] focus-within:ring-2 focus-within:ring-[var(--ui-ring)]"
          title="Text color"
        >
          <span class="text-xs font-bold" style="color: {textColor}">A</span>
          <input
            class="absolute inset-0 cursor-pointer opacity-0"
            type="color"
            value={textColor}
            aria-label="Text color"
            onchange={(event) =>
              setTextColor((event.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <label
          class="relative flex size-7.5 cursor-pointer items-center justify-center rounded-md text-[var(--ui-muted-foreground)] hover:bg-[var(--ui-secondary)] hover:text-[var(--ui-foreground)] hover:text-[var(--ui-foreground)] focus-within:ring-2 focus-within:ring-[var(--ui-ring)]"
          title="Highlight color"
        >
          <Highlighter class="size-3.5" style="color: {highlightColor}" />
          <input
            class="absolute inset-0 cursor-pointer opacity-0"
            type="color"
            value={highlightColor}
            aria-label="Highlight color"
            onchange={(event) =>
              toggleHighlight((event.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <Button
          variant="ghost"
          size="sm"
          class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
          onclick={toggleTextColor}
          title="Toggle text color"
        >
          <span class="text-xs font-bold">A</span>
        </Button>
      </div>

      <Separator orientation="vertical" class="h-4 mx-1.5 opacity-60" />
      <div class="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.bulletList
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={toggleBulletList}
          title="Bullet list"
        >
          <List class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.orderedList
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={toggleOrderedList}
          title="Numbered list"
        >
          <ListOrdered class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.blockquote
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={toggleBlockquote}
          title="Quote"
        >
          <Quote class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.codeBlock
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={toggleCodeBlock}
          title="Code block"
        >
          <Code class="size-3.5" />
        </Button>
      </div>

      <Separator orientation="vertical" class="h-4 mx-1.5 opacity-60" />

      <div class="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.alignLeft
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={() => setAlign("left")}
          title="Align left"
        >
          <AlignLeft class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.alignCenter
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={() => setAlign("center")}
          title="Align center"
        >
          <AlignCenter class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.alignRight
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={() => setAlign("right")}
          title="Align right"
        >
          <AlignRight class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.alignJustify
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={() => setAlign("justify")}
          title="Align justify"
        >
          <AlignJustify class="size-3.5" />
        </Button>
      </div>

      <Separator orientation="vertical" class="h-4 mx-1.5 opacity-60" />

      <div class="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          class={cn(
            "size-7.5 p-0 rounded-md transition-colors",
            isActive.link
              ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
              : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
          )}
          onclick={setLink}
          title="Insert link"
        >
          <LinkIcon class="size-3.5" />
        </Button>
        {#if isActive.link}
          <Button
            variant="ghost"
            size="sm"
            class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
            onclick={() => editor?.chain().focus().unsetLink().run()}
            title="Remove link"
          >
            <Unlink class="size-3.5" />
          </Button>
        {/if}
        <Button
          variant="ghost"
          size="sm"
          class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
          onclick={() => (showFindReplace = !showFindReplace)}
          title="Find and replace"
        >
          <Search class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
          onclick={exportHtml}
          title="Export HTML"
        >
          <Download class="size-3.5" /><span class="sr-only">Export HTML</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class="hidden size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)] sm:inline-flex"
          onclick={exportMarkdown}
          title="Export Markdown"
        >
          <FileText class="size-3.5" /><span class="sr-only"
            >Export Markdown</span
          >
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
          onclick={setImage}
          title="Insert image"
        >
          <ImageIcon class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
          onclick={insertTable}
          title="Insert table"
        >
          <TableIcon class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
          onclick={addYoutube}
          title="Embed YouTube video"
        >
          <Video class="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class="size-7.5 p-0 rounded-md text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]"
          onclick={insertHorizontalRule}
          title="Divider line"
        >
          <Minus class="size-3.5" />
        </Button>
      </div>
      {#if uploadingCount > 0}
        <span
          class="ml-auto text-xs text-[var(--ui-muted-foreground)] font-medium"
        >
          Uploading {uploadingCount} image{uploadingCount > 1 ? "s" : ""}...
        </span>
      {/if}
    </div>
  {/if}
  {#if editable && mode === "classic" && showFindReplace}
    <div
      class="flex flex-wrap items-center gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-secondary)]/30 px-3 py-2"
      role="search"
      aria-label="Find and replace"
    >
      <Input
        class="h-8 min-w-32 flex-1 sm:max-w-56"
        bind:value={findQuery}
        placeholder="Find text"
        aria-label="Find text"
        oninput={updateSearchMatches}
        onkeydown={(event) => event.key === "Enter" && findNext()}
      />
      <Input
        class="h-8 min-w-32 flex-1 sm:max-w-56"
        bind:value={replaceQuery}
        placeholder="Replace with"
        aria-label="Replace with"
      />
      <span
        class="text-xs tabular-nums text-[var(--ui-muted-foreground)]"
        aria-live="polite">{findCount} match{findCount === 1 ? "" : "es"}</span
      >
      <Button variant="outline" size="sm" onclick={findNext}>Find next</Button>
      <Button variant="outline" size="sm" onclick={replaceCurrent}
        >Replace</Button
      >
      <Button variant="outline" size="sm" onclick={replaceAll}
        >Replace all</Button
      >
    </div>
  {/if}
  <div
    bind:this={editorEl}
    class="rich-text-content prose prose-sm max-w-none p-5 sm:p-7 focus:outline-none"
    style="min-height: {height}px;"
  ></div>

  <!-- Slash Command Popover Menu -->
  {#if showSlashMenu && slashFilteredCommands.length > 0}
    <div
      class="absolute z-50 w-64 max-h-72 overflow-y-auto rounded-xl border border-[var(--ui-border)] bg-[var(--ui-popover)] p-1.5 shadow-2xl text-[var(--ui-popover-foreground)] animate-in fade-in-50 zoom-in-95"
      style="top: {slashMenuPos.top}px; left: {slashMenuPos.left}px;"
    >
      <div
        class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ui-muted-foreground)]"
      >
        Basic blocks
      </div>
      {#each slashFilteredCommands as cmd, i (cmd.title)}
        {@const Icon = cmd.icon}
        <button
          type="button"
          class={cn(
            "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer",
            i === slashIndex
              ? "bg-[var(--ui-accent)] text-[var(--ui-accent-foreground)]"
              : "hover:bg-[var(--ui-secondary)]",
          )}
          onmouseenter={() => (slashIndex = i)}
          onclick={() => executeSlashCommand(cmd)}
        >
          <div
            class="flex size-7 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-card)] shrink-0"
          >
            <Icon class="size-4 text-[var(--ui-foreground)]" />
          </div>
          <div class="flex flex-col min-w-0">
            <span class="text-xs font-semibold text-[var(--ui-foreground)]"
              >{cmd.title}</span
            >
            <span class="text-[10px] text-[var(--ui-muted-foreground)] truncate"
              >{cmd.desc}</span
            >
          </div>
        </button>
      {/each}
    </div>
  {/if}

  <!-- BubbleMenu: floating toolbar on text selection (element bound for TipTap) -->
  <div
    bind:this={bubbleMenuEl}
    role="toolbar"
    aria-label="Selection formatting"
    class="rich-text-bubble flex items-center gap-1 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-card)]/90 px-1.5 py-1 shadow-xl backdrop-blur-md animate-in fade-in-50 zoom-in-95"
  >
    {#if editor && editable && mode !== "none"}
      <Button
        aria-label="Bold"
        aria-pressed={!!isActive.bold}
        variant="ghost"
        size="sm"
        class={cn(
          "size-7 p-0 rounded-md transition-colors",
          isActive.bold
            ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
            : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
        )}
        onclick={toggleBold}
      >
        <Bold class="size-3.5" />
      </Button>
      <Button
        aria-label="Italic"
        aria-pressed={!!isActive.italic}
        variant="ghost"
        size="sm"
        class={cn(
          "size-7 p-0 rounded-md transition-colors",
          isActive.italic
            ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
            : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
        )}
        onclick={toggleItalic}
      >
        <Italic class="size-3.5" />
      </Button>
      <Button
        aria-label="Underline"
        aria-pressed={!!isActive.underline}
        variant="ghost"
        size="sm"
        class={cn(
          "size-7 p-0 rounded-md transition-colors",
          isActive.underline
            ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
            : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
        )}
        onclick={toggleUnderline}
      >
        <UnderlineIcon class="size-3.5" />
      </Button>
      <Button
        aria-label="Strike"
        aria-pressed={!!isActive.strike}
        variant="ghost"
        size="sm"
        class={cn(
          "size-7 p-0 rounded-md transition-colors",
          isActive.strike
            ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
            : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
        )}
        onclick={toggleStrike}
      >
        <Strikethrough class="size-3.5" />
      </Button>
      <Button
        aria-label="Highlight"
        aria-pressed={!!isActive.highlight}
        variant="ghost"
        size="sm"
        class={cn(
          "size-7 p-0 rounded-md transition-colors",
          isActive.highlight
            ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
            : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
        )}
        onclick={() => toggleHighlight("#fef08a")}
      >
        <Highlighter class="size-3.5" />
      </Button>
      <Button
        aria-label="Link"
        aria-pressed={!!isActive.link}
        variant="ghost"
        size="sm"
        class={cn(
          "size-7 p-0 rounded-md transition-colors",
          isActive.link
            ? "bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] font-bold shadow-xs"
            : "text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] hover:bg-[var(--ui-secondary)]",
        )}
        onclick={setLink}
      >
        <LinkIcon class="size-3.5" />
      </Button>
    {/if}
  </div>
</div>

<style>
  :global(.rich-text-editor .tiptap) {
    outline: none;
  }
  :global(.rich-text-editor .tiptap p.is-editor-empty:first-child::before) {
    content: attr(data-placeholder);
    float: left;
    color: var(--ui-muted-foreground);
    pointer-events: none;
    height: 0;
  }
  :global(.rich-text-editor .tiptap h1) {
    font-size: 1.5rem;
    font-weight: 700;
    margin: 0.5rem 0;
  }
  :global(.rich-text-editor .tiptap h2) {
    font-size: 1.25rem;
    font-weight: 600;
    margin: 0.5rem 0;
  }
  :global(.rich-text-editor .tiptap h3) {
    font-size: 1.125rem;
    font-weight: 600;
    margin: 0.5rem 0;
  }
  :global(.rich-text-editor .tiptap ul) {
    list-style-type: disc;
    padding-left: 1.5rem;
  }
  :global(.rich-text-editor .tiptap ol) {
    list-style-type: decimal;
    padding-left: 1.5rem;
  }
  :global(.rich-text-editor .tiptap blockquote) {
    border-left: 3px solid var(--ui-primary);
    padding-left: 1rem;
    margin-left: 0;
    color: var(--ui-muted-foreground);
  }
  /* Task List / Checklists */
  :global(.rich-text-editor .tiptap ul[data-type="taskList"]) {
    list-style: none;
    padding: 0;
  }
  :global(.rich-text-editor .tiptap ul[data-type="taskList"] li) {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    margin: 0.25rem 0;
  }
  :global(.rich-text-editor .tiptap ul[data-type="taskList"] li > label) {
    user-select: none;
    margin-top: 0.2rem;
  }
  :global(
    .rich-text-editor
      .tiptap
      ul[data-type="taskList"]
      li
      > label
      input[type="checkbox"]
  ) {
    cursor: pointer;
    accent-color: var(--ui-primary);
    width: 1rem;
    height: 1rem;
    border-radius: 0.25rem;
  }
  :global(
    .rich-text-editor
      .tiptap
      ul[data-type="taskList"]
      li[data-checked="true"]
      > div
  ) {
    text-decoration: line-through;
    color: var(--ui-muted-foreground);
  }

  /* Callout Boxes */
  :global(.rich-text-editor .tiptap .callout-box) {
    background: var(--ui-secondary);
    border-radius: 0.75rem;
    padding: 0.875rem 1rem;
    border: 1px solid var(--ui-border);
    margin: 0.75rem 0;
    display: flex;
    gap: 0.75rem;
  }
  :global(.rich-text-editor .tiptap .callout-info) {
    background: color-mix(in oklch, var(--ui-info) 8%, transparent);
    border-color: color-mix(in oklch, var(--ui-info) 30%, transparent);
  }
  :global(.rich-text-editor .tiptap .callout-warning) {
    background: color-mix(in oklch, var(--ui-warning) 8%, transparent);
    border-color: color-mix(in oklch, var(--ui-warning) 30%, transparent);
  }
  :global(.rich-text-editor .tiptap .callout-tip) {
    background: color-mix(in oklch, var(--ui-success) 8%, transparent);
    border-color: color-mix(in oklch, var(--ui-success) 30%, transparent);
  }
  :global(.rich-text-editor .tiptap pre) {
    background: var(--ui-secondary);
    border-radius: 0.5rem;
    padding: 0.75rem 1rem;
    font-family: monospace;
    font-size: 0.875rem;
  }
  :global(.rich-text-editor .tiptap code) {
    background: var(--ui-secondary);
    border-radius: 0.25rem;
    padding: 0.125rem 0.25rem;
    font-size: 0.875em;
  }
  :global(.rich-text-editor .tiptap pre code) {
    background: none;
    padding: 0;
  }
  :global(.rich-text-editor .tiptap img) {
    max-width: 100%;
    border-radius: 0.5rem;
  }
  :global(.rich-text-editor .tiptap a.image-link) {
    display: block;
    text-align: center;
  }
  :global(.rich-text-editor .tiptap a.image-link img) {
    display: block;
    margin: 0 auto;
  }
  :global(.rich-text-editor .tiptap hr) {
    border: none;
    border-top: 1px solid var(--ui-border);
    margin: 1rem 0;
  }
  :global(.rich-text-editor .tiptap table) {
    border-collapse: collapse;
    width: 100%;
    margin: 1em 0;
    overflow: hidden;
  }
  :global(.rich-text-editor .tiptap th),
  :global(.rich-text-editor .tiptap td) {
    border: 1px solid var(--ui-border);
    padding: 0.5rem 0.75rem;
    text-align: left;
    position: relative;
    min-width: 80px;
  }
  :global(.rich-text-editor .tiptap th) {
    background: var(--ui-secondary);
    font-weight: 600;
  }
  :global(.rich-text-editor .tiptap td.selectedCell) {
    background: color-mix(in srgb, var(--ui-primary) 10%, transparent);
  }
  :global(.rich-text-editor .tiptap .selectedCell::after) {
    content: "";
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.05);
    pointer-events: none;
  }
  :global(.rich-text-editor .tiptap .column-resize-handle) {
    position: absolute;
    right: -2px;
    top: 0;
    bottom: 0;
    width: 4px;
    background: var(--ui-primary);
    cursor: col-resize;
  }

  /* YouTube / Video embed */
  :global(.rich-text-editor .tiptap .video-wrapper) {
    position: relative;
    padding-bottom: 56.25%;
    height: 0;
    overflow: hidden;
    margin: 1.5rem 0;
    border-radius: 0.75rem;
    background: var(--ui-secondary);
  }
  :global(.rich-text-editor .tiptap .video-wrapper iframe) {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    border: 0;
  }

  /* Typography smart-quotes styling (cosmetic, TipTap handles conversion) */
  :global(.rich-text-editor .tiptap mark) {
    background-color: #fef08a;
    padding: 0.1em 0.2em;
    border-radius: 2px;
  }

  /* Rich-text surface contract: survives host Tailwind scanning boundaries. */
  :global(.rich-text-editor) {
    position: relative;
    --rich-text-content-width: 72ch;
    color: var(--ui-foreground);
  }
  :global(.rich-text-toolbar) {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    overflow-x: auto;
    overscroll-behavior-inline: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--ui-border) transparent;
  }
  :global(.rich-text-bubble) {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    max-inline-size: calc(100vw - 1rem);
    overflow-x: auto;
    background: var(--ui-card);
    color: var(--ui-foreground);
  }
  :global(.rich-text-toolbar > div) {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }
  :global(.rich-text-content) {
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--ui-card);
  }
  :global(.rich-text-content .tiptap) {
    max-width: var(--rich-text-content-width);
    margin: 0 auto;
  }
  :global(.rich-text-content .tiptap ::selection) {
    background: color-mix(in oklch, var(--ui-primary) 24%, transparent);
  }
  :global(.rich-text-content .tiptap p.is-editor-empty:first-child::before) {
    color: color-mix(in oklch, var(--ui-muted-foreground) 80%, transparent);
  }
  :global(.rich-text-content .tiptap:focus) {
    outline: none;
  }

  /* Polished document surface */
  :global(.rich-text-content .tiptap) {
    color: var(--ui-foreground);
    caret-color: var(--ui-primary);
    line-height: 1.75;
    font-size: 0.9375rem;
  }
  :global(.rich-text-content .tiptap > :first-child) {
    margin-top: 0;
  }
  :global(.rich-text-content .tiptap > :last-child) {
    margin-bottom: 0;
  }
  :global(.rich-text-editor .tiptap p) {
    margin: 0.65rem 0;
  }
  :global(.rich-text-editor .tiptap h1),
  :global(.rich-text-editor .tiptap h2),
  :global(.rich-text-editor .tiptap h3) {
    color: var(--ui-foreground);
    letter-spacing: -0.025em;
    line-height: 1.25;
  }
  :global(.rich-text-editor .tiptap h1) {
    font-size: clamp(1.5rem, 3vw, 2rem);
    margin: 1.75rem 0 0.75rem;
  }
  :global(.rich-text-editor .tiptap h2) {
    font-size: clamp(1.25rem, 2.5vw, 1.5rem);
    margin: 1.5rem 0 0.65rem;
  }
  :global(.rich-text-editor .tiptap h3) {
    font-size: 1.125rem;
    margin: 1.25rem 0 0.5rem;
  }
  :global(.rich-text-editor .tiptap strong) {
    font-weight: 700;
    color: var(--ui-foreground);
  }
  :global(.rich-text-editor .tiptap a:not(.image-link)) {
    color: var(--ui-primary);
    text-decoration: underline;
    text-decoration-color: color-mix(
      in oklch,
      var(--ui-primary) 35%,
      transparent
    );
    text-underline-offset: 3px;
  }
  :global(.rich-text-editor .tiptap a:not(.image-link):hover) {
    text-decoration-color: var(--ui-primary);
  }
  :global(.rich-text-editor .tiptap ul),
  :global(.rich-text-editor .tiptap ol) {
    margin: 0.75rem 0;
  }
  :global(.rich-text-editor .tiptap li + li) {
    margin-top: 0.25rem;
  }
  :global(.rich-text-editor .tiptap blockquote) {
    background: color-mix(in oklch, var(--ui-primary) 5%, transparent);
    border-left-width: 3px;
    border-radius: 0 0.5rem 0.5rem 0;
    padding: 0.75rem 1rem;
    margin: 1rem 0;
  }
  :global(.rich-text-editor .tiptap pre) {
    border: 1px solid var(--ui-border);
    background: var(--ui-secondary);
    color: var(--ui-foreground);
    box-shadow: inset 0 1px 0 color-mix(in oklch, white 5%, transparent);
    overflow-x: auto;
  }
  :global(.rich-text-editor .tiptap code:not(pre code)) {
    color: var(--ui-primary);
    border: 1px solid color-mix(in oklch, var(--ui-primary) 15%, transparent);
  }
  :global(.rich-text-editor .tiptap table) {
    display: block;
    overflow-x: auto;
    border: 1px solid var(--ui-border);
    border-radius: 0.625rem;
    background: var(--ui-card);
  }
  :global(.rich-text-editor .tiptap th),
  :global(.rich-text-editor .tiptap td) {
    min-width: 7rem;
    border-color: var(--ui-border);
    padding: 0.625rem 0.75rem;
  }
  :global(.rich-text-editor .tiptap th) {
    color: var(--ui-foreground);
    background: var(--ui-secondary);
    font-size: 0.8125rem;
  }
  :global(.rich-text-editor .tiptap td) {
    color: var(--ui-foreground);
  }
  :global(.rich-text-editor .tiptap .selectedCell) {
    background: color-mix(in oklch, var(--ui-primary) 12%, transparent);
  }
  :global(.rich-text-editor .tiptap .selectedCell::after) {
    background: color-mix(in oklch, var(--ui-primary) 10%, transparent);
  }
  :global(.rich-text-editor .tiptap img) {
    border: 1px solid var(--ui-border);
    box-shadow: 0 8px 24px
      color-mix(in oklch, var(--ui-foreground) 10%, transparent);
    transition: box-shadow 150ms ease-out;
  }
  :global(.rich-text-editor .tiptap img:hover) {
    box-shadow: 0 12px 30px
      color-mix(in oklch, var(--ui-foreground) 16%, transparent);
  }
  :global(.rich-text-editor .tiptap .callout-box) {
    box-shadow: 0 1px 2px
      color-mix(in oklch, var(--ui-foreground) 6%, transparent);
  }
  :global(.rich-text-editor .tiptap hr) {
    border-top-color: var(--ui-border);
    margin: 1.5rem 0;
  }
  :global(.rich-text-editor .tiptap:focus-visible) {
    outline: none;
  }

  @media (max-width: 640px) {
    :global(.rich-text-toolbar) {
      scrollbar-width: none;
    }
    :global(.rich-text-toolbar button),
    :global(.rich-text-bubble button) {
      min-inline-size: 2.5rem;
      min-block-size: 2.5rem;
    }
    :global(.rich-text-toolbar::-webkit-scrollbar) {
      display: none;
    }
    :global(.rich-text-content .tiptap) {
      font-size: 0.875rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.rich-text-editor),
    :global(.rich-text-editor .tiptap img) {
      transition: none;
    }
  }
</style>
