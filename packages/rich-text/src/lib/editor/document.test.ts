import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import { Editor } from "@tiptap/core";
import { RichTextEditor, type RichTextDocument } from "../index.js";
import { fileToDataUrl } from "./images.js";

afterEach(cleanup);
describe("editor document contract", () => {
  it("keeps HTML consumers working and round trips a formatted JSON document", async () => {
    const onUpdate = vi.fn();
    const onDocumentChange = vi.fn<(d: RichTextDocument) => void>();
    const view = render(RichTextEditor, {
      content: "<p>Project</p>",
      onUpdate,
      onDocumentChange,
      ariaLabel: "Project notes",
    });
    const node = view.getByRole("textbox", {
      name: "Project notes",
    }) as HTMLElement & { editor: Editor };
    expect(onDocumentChange).not.toHaveBeenCalled();
    node.editor.commands.insertContentAt(8, {
      type: "text",
      marks: [{ type: "bold" }],
      text: " booth",
    });
    expect(onDocumentChange).toHaveBeenCalledTimes(1);
    const [doc] = onDocumentChange.mock.calls[0];
    expect(onUpdate).toHaveBeenCalledWith(doc.html);
    expect(doc.html).toContain("<strong> booth</strong>");
    expect(doc.text).toBe("Project booth");
    expect(doc.json.type).toBe("doc");
    view.unmount();
    const second = render(RichTextEditor, {
      content: doc.json,
      mode: "none",
      onUpdate,
    });
    expect(second.getByRole("textbox").innerHTML).toBe(doc.html);
    expect(
      second.queryByRole("toolbar", { name: "Text formatting" }),
    ).toBeNull();
    expect(onUpdate).toHaveBeenCalledTimes(1);
    await second.rerender({ editable: false });
    expect(second.getByRole("textbox").getAttribute("contenteditable")).toBe(
      "false",
    );
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });
  it("keeps structured callout content and returns empty text after clearing", () => {
    const onDocumentChange = vi.fn();
    const view = render(RichTextEditor, {
      content: {
        type: "doc",
        content: [
          {
            type: "callout",
            attrs: { type: "warning" },
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Review" }],
              },
            ],
          },
        ],
      },
      onDocumentChange,
      mode: "bubble",
    });
    const node = view.getByRole("textbox") as HTMLElement & { editor: Editor };
    expect(node.querySelector(".callout-warning")?.textContent).toBe("Review");
    node.editor.commands.clearContent();
    expect(onDocumentChange).toHaveBeenCalledWith(
      expect.objectContaining({
        html: "<p></p>",
        text: "",
        json: expect.objectContaining({ type: "doc" }),
      }),
    );
  });
  it("reads a pasted image when no uploader is configured", async () => {
    expect(
      await fileToDataUrl(new File(["abc"], "ab.png", { type: "image/png" })),
    ).toBe("data:image/png;base64,YWJj");
  });
});
