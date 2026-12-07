/** ProseMirror utilise des attributs sans prototype, incompatibles avec les actions React. */
export function serializeEditorDocument(document: unknown): unknown {
  return JSON.parse(JSON.stringify(document)) as unknown;
}
