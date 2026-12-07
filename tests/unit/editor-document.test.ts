import { describe, expect, it } from "vitest";
import { serializeEditorDocument } from "@/features/articles/editor-document";
import { parseAndValidateBody } from "@/features/articles/tiptap";

describe("transmission du document aux actions serveur", () => {
  it("transforme les attributs ProseMirror sans prototype en objets JSON ordinaires", () => {
    const attrs: Record<string, unknown> = Object.assign(Object.create(null), { assetId: "media-cacao", alt: "Fèves de cacao", src: null });
    const doc = { type: "doc", content: [{ type: "image", attrs }] };
    const serialized = serializeEditorDocument(doc) as typeof doc;
    expect(Object.getPrototypeOf(serialized.content[0]!.attrs)).toBe(Object.prototype);
    expect(serialized).toEqual(doc);
    expect(serialized.content[0]!.attrs).not.toBe(attrs);
    expect(parseAndValidateBody(serialized).doc.content).toHaveLength(1);
  });
  it("préserve les attributs de titre et la validation des liens dangereux", () => {
    const heading = { type: "heading", attrs: Object.assign(Object.create(null), { level: 2 }), content: [{ type: "text", text: "Préparer les images" }] };
    expect(parseAndValidateBody(serializeEditorDocument({ type: "doc", content: [heading] })).text).toBe("Préparer les images");
    expect(() => parseAndValidateBody(serializeEditorDocument({ type: "doc", content: [{ type: "image", attrs: { assetId: "media", alt: "Image", src: "https://example.invalid/image.png" } }] }))).toThrow(/source externe/);
  });
});
