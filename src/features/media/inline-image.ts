import TiptapImage from "@tiptap/extension-image";

/** L’identifiant de bibliothèque détermine toujours la source de l’aperçu. */
export const InlineImage = TiptapImage.extend({
  addAttributes() {
    return { ...this.parent?.(), assetId: { default: null } };
  },
  renderHTML({ node, HTMLAttributes }) {
    const assetId: unknown = node.attrs["assetId"];
    return ["img", {
      ...this.options.HTMLAttributes,
      ...HTMLAttributes,
      src: typeof assetId === "string" && assetId ? `/api/media/${assetId}` : undefined,
    }];
  },
});
