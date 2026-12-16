import { Mark, Node, mergeAttributes } from "@tiptap/core";
import Image from "@tiptap/extension-image";
export const TextColor = Mark.create({
  name: "textColor",
  addAttributes() {
    return { color: { default: null } };
  },
  parseHTML() {
    return [
      {
        tag: "span[data-text-color]",
        getAttrs: (element) => ({
          color:
            (element as HTMLElement).style.color ||
            element.getAttribute("color") ||
            null,
        }),
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    const color = HTMLAttributes.color;
    return [
      "span",
      mergeAttributes({
        "data-text-color": "",
        style: color ? `color: ${color}` : undefined,
      }),
      0,
    ];
  },
});

/** Image with href/alt/title attributes — renders as <a><img></a> when href set */
export const CustomImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      href: { default: null },
      alt: { default: "" },
      title: { default: "" },
      target: { default: "_blank" },
    };
  },
  renderHTML({ HTMLAttributes }) {
    const { href, target, alt, title, ...rest } = HTMLAttributes;
    const img = [
      "img",
      mergeAttributes(this.options.HTMLAttributes, rest, { alt, title }),
    ] as const;
    if (typeof href === "string" && /^(https?:\/\/|\/[^/]|#)/i.test(href)) {
      return [
        "a",
        { href, target, rel: "noopener noreferrer", class: "image-link" },
        img,
      ];
    }
    return img;
  },
});

/** YouTube iframe embed node */
export const CustomYoutube = Node.create({
  name: "youtube",
  group: "block",
  atom: true,
  addAttributes() {
    return { src: { default: null } };
  },
  parseHTML() {
    return [
      { tag: "iframe[src*='youtube.com']" },
      { tag: "iframe[src*='youtu.be']" },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    if (
      !/^https:\/\/(?:www\.)?youtube\.com\/embed\/[a-zA-Z0-9_-]{11}$/.test(
        HTMLAttributes.src ?? "",
      )
    )
      return ["div", { class: "video-wrapper" }];
    return [
      "div",
      { class: "video-wrapper" },
      [
        "iframe",
        mergeAttributes(HTMLAttributes, {
          width: "100%",
          height: "315",
          allowfullscreen: "true",
        }),
      ],
    ];
  },
});

export const SubPage = Node.create({
  name: "subpage",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      id: { default: null },
      title: { default: "Untitled Sub-page" },
      icon: { default: "📄" },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="subpage"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "subpage",
        class:
          "subpage-block my-2 flex items-center gap-2.5 px-3 py-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-card)] hover:bg-[var(--ui-secondary)]/50 transition-colors cursor-pointer shadow-xs group",
        "data-page-id": HTMLAttributes.id,
        "data-page-title": HTMLAttributes.title,
      }),
      [
        "span",
        { class: "text-base shrink-0 select-none" },
        HTMLAttributes.icon || "📄",
      ],
      [
        "span",
        {
          class:
            "text-sm font-semibold text-[var(--ui-foreground)] underline-offset-4 group-hover:underline truncate",
        },
        HTMLAttributes.title || "Untitled Sub-page",
      ],
    ];
  },
});

/** Callout block extension with type icon & colored border */
export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return {
      type: { default: "info" }, // info | warning | tip
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "callout",
        class: `callout-box callout-${HTMLAttributes.type || "info"} my-3 p-3.5 rounded-xl border flex gap-3`,
      }),
      0,
    ];
  },
});
