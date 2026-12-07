/**
 * Validation serveur du corps TipTap (M1 + images inline M3).
 * Nœuds autorisés : texte structuré simple, images inline référençant
 * un asset de la bibliothèque (assetId + alt, aucune URL arbitraire),
 * sans HTML brut, liens http(s) ou internes validés.
 * Taille maximale : 200 Kio de JSON.
 */

export const ARTICLE_BODY_MAX_BYTES = 200 * 1024;
const MAX_NODES = 2000;
const MAX_DEPTH = 8;
const MAX_TEXT_LENGTH = 100_000;
const MAX_INLINE_IMAGES = 20;

const TEXT_NODES = new Set(["doc", "paragraph", "text", "hardBreak", "image"]);
const BLOCK_NODES = new Set([
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "horizontalRule",
]);
const ALLOWED_NODES = new Set([...TEXT_NODES, ...BLOCK_NODES]);
const ALLOWED_MARKS = new Set(["bold", "italic", "strike", "link"]);

export interface ValidatedBody {
  doc: TipTapDoc;
  text: string;
}

export interface TipTapDoc {
  type: "doc";
  content?: TipTapNode[];
}

export interface TipTapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  text?: string;
}

export class BodyValidationError extends Error {
  readonly fieldErrors: Record<string, string[]>;
  constructor(message: string) {
    super(message);
    this.name = "BodyValidationError";
    this.fieldErrors = { bodyJson: [message] };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Un lien est sûr : http(s) absolu ou chemin interne /... sans javascript:. */
export function isSafeHref(href: unknown): boolean {
  if (typeof href !== "string" || href.length === 0 || href.length > 2048) return false;
  const trimmed = href.trim();
  if (/^javascript:/i.test(trimmed) || /^data:/i.test(trimmed) || /^vbscript:/i.test(trimmed)) {
    return false;
  }
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

interface WalkState {
  nodes: number;
  chars: number;
  texts: string[];
  images: number;
  assetIds: string[];
}

/** URL canonique d'un asset inline (seule source autorisée côté client). */
export function inlineMediaUrl(assetId: string): string {
  return `/api/media/${assetId}`;
}

function validateImageNode(node: Record<string, unknown>, state: WalkState): void {
  state.images += 1;
  if (state.images > MAX_INLINE_IMAGES) {
    throw new BodyValidationError("Trop d'images dans le corps : 20 maximum");
  }
  if (node.marks !== undefined) {
    throw new BodyValidationError("Image inline : aucune mise en forme autorisée");
  }
  if (node.content !== undefined) {
    throw new BodyValidationError("Image inline : aucun contenu imbriqué");
  }
  const attrs = node.attrs;
  if (!isRecord(attrs)) {
    throw new BodyValidationError("Image inline invalide : sélectionnez une image de la bibliothèque");
  }
  const assetId = attrs["assetId"];
  if (typeof assetId !== "string" || assetId.length === 0 || assetId.length > 128) {
    throw new BodyValidationError("Image inline invalide : sélectionnez une image de la bibliothèque");
  }
  const src = attrs["src"];
  if (src !== undefined && src !== null && src !== inlineMediaUrl(assetId)) {
    throw new BodyValidationError("Image inline : source externe interdite, utilisez la bibliothèque");
  }
  const alt = attrs["alt"];
  if (typeof alt !== "string" || alt.trim().length === 0) {
    throw new BodyValidationError("Image inline : texte alternatif requis");
  }
  if (alt.length > 250) {
    throw new BodyValidationError("Image inline : texte alternatif trop long (250 maximum)");
  }
  if (!state.assetIds.includes(assetId)) state.assetIds.push(assetId);
}

function validateNode(node: unknown, depth: number, state: WalkState): void {
  state.nodes += 1;
  if (state.nodes > MAX_NODES) {
    throw new BodyValidationError("Corps trop volumineux : trop de blocs");
  }
  if (depth > MAX_DEPTH) {
    throw new BodyValidationError("Corps trop imbriqué : structure rejetée");
  }
  if (!isRecord(node) || typeof node.type !== "string") {
    throw new BodyValidationError("Bloc de contenu invalide");
  }
  if (!ALLOWED_NODES.has(node.type)) {
    throw new BodyValidationError(`Type de bloc non autorisé : ${node.type}`);
  }
  if (node.type === "image") {
    validateImageNode(node, state);
    return;
  }
  if (node.type === "heading") {
    const level = (node.attrs as Record<string, unknown> | undefined)?.level;
    if (level !== 2 && level !== 3) {
      throw new BodyValidationError("Titres autorisés : niveau 2 et 3 uniquement");
    }
  }
  if (node.marks !== undefined) {
    if (!Array.isArray(node.marks)) throw new BodyValidationError("Marques de texte invalides");
    for (const mark of node.marks) {
      if (!isRecord(mark) || typeof mark.type !== "string" || !ALLOWED_MARKS.has(mark.type)) {
        throw new BodyValidationError("Mise en forme non autorisée");
      }
      if (mark.type === "link") {
        const href = (mark.attrs as Record<string, unknown> | undefined)?.href;
        if (!isSafeHref(href)) {
          throw new BodyValidationError("Lien rejeté : adresse invalide ou dangereuse");
        }
      }
    }
  }
  if (node.type === "text") {
    if (typeof node.text !== "string") throw new BodyValidationError("Texte invalide");
    state.chars += node.text.length;
    if (state.chars > MAX_TEXT_LENGTH) {
      throw new BodyValidationError("Corps trop long : texte rejeté");
    }
    state.texts.push(node.text);
  }
  if (node.content !== undefined) {
    if (!Array.isArray(node.content)) throw new BodyValidationError("Contenu de bloc invalide");
    for (const child of node.content) validateNode(child, depth + 1, state);
  }
}

/** Valide le JSON TipTap et dérive le texte brut côté serveur. */
export function parseAndValidateBody(input: unknown): ValidatedBody {
  let jsonSize = 0;
  try {
    jsonSize = JSON.stringify(input)?.length ?? 0;
  } catch {
    throw new BodyValidationError("Corps illisible : JSON invalide");
  }
  if (jsonSize > ARTICLE_BODY_MAX_BYTES) {
    throw new BodyValidationError("Corps trop volumineux : 200 Kio maximum");
  }
  if (!isRecord(input) || input.type !== "doc") {
    throw new BodyValidationError("Corps invalide : document attendu");
  }
  if (input.content !== undefined && !Array.isArray(input.content)) {
    throw new BodyValidationError("Corps invalide : contenu attendu");
  }
  const state: WalkState = { nodes: 0, chars: 0, texts: [], images: 0, assetIds: [] };
  for (const child of (input.content as unknown[] | undefined) ?? []) {
    validateNode(child, 1, state);
  }
  const doc = input as unknown as TipTapDoc;
  // Les alts des images ne comptent pas comme texte : un corps sans texte reste vide.
  const text = state.texts.join(" ").replace(/\s+/g, " ").trim();
  return { doc, text };
}

/**
 * Identifiants des assets inline d'un document déjà validé.
 * Sert à maintenir les relations ArticleMedia / PortraitMedia en transaction.
 */
export function extractInlineMediaIds(doc: TipTapDoc): string[] {
  const ids: string[] = [];
  function walk(node: TipTapNode): void {
    if (node.type === "image") {
      const assetId = (node.attrs as Record<string, unknown> | undefined)?.["assetId"];
      if (typeof assetId === "string" && assetId.length > 0 && !ids.includes(assetId)) {
        ids.push(assetId);
      }
      return;
    }
    for (const child of node.content ?? []) walk(child);
  }
  walk(doc);
  return ids;
}

/** Vrai si le document ne contient aucun texte (brouillon vide autorisé, publication non). */
export function isEmptyBodyText(text: string): boolean {
  return text.length === 0;
}
