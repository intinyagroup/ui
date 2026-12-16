import type { Editor, JSONContent } from "@tiptap/core";

/** Three representations of the same editor revision. Persist json for editing. */
export type RichTextDocument = {
  json: JSONContent;
  html: string;
  text: string;
};

export type RichTextContent = string | JSONContent;

export function readDocument(editor: Editor): RichTextDocument {
  return {
    json: editor.getJSON(),
    html: editor.getHTML(),
    text: editor.getText({ blockSeparator: "\n" }),
  };
}
