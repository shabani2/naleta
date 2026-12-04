import type { TipTapDoc } from "@/features/articles/tiptap";

/**
 * Convertit un récit en texte brut en document TipTap sûr :
 * paragraphes séparés par lignes vides, texte uniquement (aucun HTML).
 * Le résultat repasse par parseAndValidateBody côté service.
 */
export function textToTipTapDoc(text: string): TipTapDoc {
  const paragraphs = text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 0);
  return {
    type: "doc",
    content: paragraphs.map((paragraph) => ({
      type: "paragraph",
      content: [{ type: "text", text: paragraph }],
    })),
  };
}

/** Chapô dérivé d'un récit quand la conversion ne précise rien. */
export function deriveExcerpt(text: string, maxLength = 300): string {
  const singleLine = text.replace(/\s+/g, " ").trim();
  if (singleLine.length <= maxLength) return singleLine;
  const cut = singleLine.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.5 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
