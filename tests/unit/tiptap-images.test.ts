import { describe, expect, it } from "vitest";

import {
  extractInlineMediaIds,
  parseAndValidateBody,
} from "@/features/articles/tiptap";

function docWithImage(attrs: unknown): unknown {
  return {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Bonjour" }] },
      { type: "image", attrs },
    ],
  };
}

describe("images inline TipTap", () => {
  it("accepte la source vide sérialisée par l’éditeur pour un identifiant de bibliothèque", () => {
    expect(parseAndValidateBody(docWithImage({ src: null, assetId: "abc123", alt: "Fèves de cacao" })).text).toBe("Bonjour");
  });
  it("accepte une image de la bibliothèque avec alt", () => {
    const result = parseAndValidateBody(
      docWithImage({ src: "/api/media/abc123", assetId: "abc123", alt: "Photo de test" }),
    );
    expect(result.text).toBe("Bonjour");
  });

  it("rejette une source externe même avec assetId", () => {
    expect(() =>
      parseAndValidateBody(
        docWithImage({ src: "https://evil.example/x.jpg", assetId: "abc123", alt: "Piège" }),
      ),
    ).toThrow(/source externe/);
  });

  it("rejette une image sans assetId, sans alt ou trop chargée", () => {
    expect(() => parseAndValidateBody(docWithImage({ alt: "Sans asset" }))).toThrow(/bibliothèque/);
    expect(() => parseAndValidateBody(docWithImage({ assetId: "abc123", alt: "" }))).toThrow(
      /alternatif/,
    );
    expect(() =>
      parseAndValidateBody(docWithImage({ assetId: "abc123", alt: "x".repeat(251) })),
    ).toThrow(/alternatif/);
  });

  it("rejette plus de 20 images et le contenu imbriqué", () => {
    const many = {
      type: "doc",
      content: Array.from({ length: 21 }, (_, i) => ({
        type: "image",
        attrs: { assetId: `id-${i}`, alt: `Image ${i}` },
      })),
    };
    expect(() => parseAndValidateBody(many)).toThrow(/20 maximum/);
    expect(() =>
      parseAndValidateBody({
        type: "doc",
        content: [{ type: "image", attrs: { assetId: "a", alt: "x" }, content: [] }],
      }),
    ).toThrow(/imbriqué/);
  });

  it("extrait les assetIds uniques d'un document validé", () => {
    const validated = parseAndValidateBody({
      type: "doc",
      content: [
        { type: "image", attrs: { assetId: "a1", alt: "Une" } },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [{ type: "image", attrs: { assetId: "a2", alt: "Deux" } }],
            },
          ],
        },
        { type: "image", attrs: { assetId: "a1", alt: "Une" } },
      ],
    });
    expect(extractInlineMediaIds(validated.doc)).toEqual(["a1", "a2"]);
  });

  it("un corps sans texte reste vide même avec image", () => {
    const result = parseAndValidateBody({
      type: "doc",
      content: [{ type: "image", attrs: { assetId: "a1", alt: "Seule image" } }],
    });
    expect(result.text).toBe("");
  });
});
