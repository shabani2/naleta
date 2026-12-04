import { describe, expect, it } from "vitest";

import {
  isEmptyBodyText,
  isSafeHref,
  parseAndValidateBody,
} from "@/features/articles/tiptap";

const validDoc = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Un titre" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Bonjour " },
        {
          type: "text",
          text: "le monde",
          marks: [{ type: "bold" }, { type: "link", attrs: { href: "https://example.com" } }],
        },
      ],
    },
  ],
};

describe("parseAndValidateBody", () => {
  it("accepte un document simple et dérive le texte", () => {
    const { text } = parseAndValidateBody(validDoc);
    expect(text).toContain("Un titre");
    expect(text).toContain("Bonjour");
    expect(isEmptyBodyText(text)).toBe(false);
  });

  it("détecte un document vide", () => {
    const { text } = parseAndValidateBody({ type: "doc", content: [] });
    expect(isEmptyBodyText(text)).toBe(true);
  });

  it("rejette les images externes sans asset de bibliothèque", () => {
    expect(() =>
      parseAndValidateBody({
        type: "doc",
        content: [{ type: "image", attrs: { src: "x" } }],
      }),
    ).toThrow(/bibliothèque/i);
  });

  it("rejette les liens javascript:", () => {
    expect(() =>
      parseAndValidateBody({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "piège",
                marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
              },
            ],
          },
        ],
      }),
    ).toThrow(/lien/i);
  });

  it("rejette les nœuds inconnus et les niveaux de titre hors allowlist", () => {
    expect(() =>
      parseAndValidateBody({ type: "doc", content: [{ type: "script", content: [] }] }),
    ).toThrow();
    expect(() =>
      parseAndValidateBody({
        type: "doc",
        content: [{ type: "heading", attrs: { level: 1 }, content: [] }],
      }),
    ).toThrow(/niveau/i);
  });

  it("rejette un document trop volumineux", () => {
    expect(() =>
      parseAndValidateBody({ type: "doc", content: [{ type: "text", text: "x".repeat(300_000) }] }),
    ).toThrow(/200 Kio/);
  });
});

describe("isSafeHref", () => {
  it("accepte https et chemins internes", () => {
    expect(isSafeHref("https://example.com/a")).toBe(true);
    expect(isSafeHref("/histoires/slug")).toBe(true);
  });

  it("refuse javascript:, data: et protocol-relative", () => {
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("data:text/html,<h1>x</h1>")).toBe(false);
    expect(isSafeHref("//evil.example.com")).toBe(false);
  });
});
