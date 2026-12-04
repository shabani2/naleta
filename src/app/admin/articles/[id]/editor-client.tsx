"use client";

import { uploadMedia } from "@/features/media/upload-client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TiptapImage from "@tiptap/extension-image";
import TiptapLink from "@tiptap/extension-link";
import { toast } from "sonner";

import {
  archiveArticleAction,
  deleteArticleAction,
  publishArticleAction,
  reopenArticleAction,
  returnArticleAction,
  submitArticleAction,
  updateArticleAction,
  updateArticleBodyAction,
} from "@/features/articles/actions";
import { ArticleBody } from "@/components/editorial/article-body";
import { MediaPicker, type LibraryOption } from "@/components/editorial/media-picker";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { TipTapDoc } from "@/features/articles/tiptap";

interface CoverInfo {
  id: string;
  altText: string | null;
  credit: string | null;
}

export interface EditorArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  bodyJson: unknown;
  categoryId: string;
  coverMediaId: string | null;
  status: "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED";
  version: number;
  featured: boolean;
  firstPublishedAt: Date | string | null;
  reviewReason: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

const STATUS_LABEL: Record<EditorArticle["status"], string> = {
  DRAFT: "Brouillon",
  IN_REVIEW: "En relecture",
  PUBLISHED: "Publié",
  ARCHIVED: "Archivé",
};

const STATUS_VARIANT: Record<EditorArticle["status"], "secondary" | "default" | "success" | "outline"> = {
  DRAFT: "secondary",
  IN_REVIEW: "default",
  PUBLISHED: "success",
  ARCHIVED: "outline",
};

const initialState = {};

/** Image inline : nœud TipTap avec assetId de la bibliothèque (aucune URL arbitraire). */
const InlineImage = TiptapImage.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      assetId: { default: null },
    };
  },
});

function Toolbar({ editor }: { editor: ReturnType<typeof useEditor> }): React.JSX.Element | null {
  if (!editor) return null;
  const items = [
    { label: "Gras", active: editor.isActive("bold"), action: () => editor.chain().focus().toggleBold().run(), tag: "strong" as const },
    { label: "Italique", active: editor.isActive("italic"), action: () => editor.chain().focus().toggleItalic().run(), tag: "em" as const },
    { label: "Titre 2", active: editor.isActive("heading", { level: 2 }), action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), tag: null },
    { label: "Titre 3", active: editor.isActive("heading", { level: 3 }), action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), tag: null },
    { label: "Liste à puces", active: editor.isActive("bulletList"), action: () => editor.chain().focus().toggleBulletList().run(), tag: null },
    { label: "Liste numérotée", active: editor.isActive("orderedList"), action: () => editor.chain().focus().toggleOrderedList().run(), tag: null },
    { label: "Citation", active: editor.isActive("blockquote"), action: () => editor.chain().focus().toggleBlockquote().run(), tag: null },
  ];
  return (
    <div className="flex flex-wrap gap-1 rounded-md border bg-muted/50 p-1" role="toolbar" aria-label="Mise en forme">
      {items.map((item) => (
        <Button
          key={item.label}
          type="button"
          variant={item.active ? "secondary" : "ghost"}
          size="sm"
          onClick={item.action}
          aria-pressed={item.active}
          title={item.label}
        >
          {item.label}
        </Button>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          const url = window.prompt("Adresse du lien (https://… ou /chemin) :");
          if (url === null) return;
          if (url === "") {
            editor.chain().focus().unsetLink().run();
            return;
          }
          editor.chain().focus().setLink({ href: url }).run();
        }}
      >
        Lien
      </Button>
    </div>
  );
}

export function ArticleEditor({
  article,
  categories,
  cover,
  isAdmin,
  mediaLibrary,
}: {
  article: EditorArticle;
  categories: { id: string; name: string }[];
  cover: CoverInfo | null;
  isAdmin: boolean;
  mediaLibrary: LibraryOption[];
}): React.JSX.Element {
  const router = useRouter();
  const version = article.version;
  const [settingsState, settingsAction, settingsPending] = useActionState<Awaited<ReturnType<typeof updateArticleAction>>, FormData>(updateArticleAction, initialState);
  const [previewJson, setPreviewJson] = useState<TipTapDoc | null>(null);
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [coverId, setCoverId] = useState<string | null>(article.coverMediaId);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const settingsSubmitted = useRef(false);
  const savedDoc = useMemo(() => article.bodyJson as TipTapDoc, [article.bodyJson]);

  useEffect(() => {
    if (settingsSubmitted.current && !settingsPending) {
      settingsSubmitted.current = false;
      if (!settingsState.error) {
        toast.success("Réglages enregistrés");
        router.refresh();
      }
    }
  }, [settingsPending, settingsState, router]);

  useEffect(() => {
    function onLeave(event: BeforeUnloadEvent): void {
      if (dirty) event.preventDefault();
    }
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  function insertInlineImage(assetId: string, alt: string): void {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: "image",
        attrs: { src: `/api/media/${assetId}`, assetId, alt },
      })
      .run();
    setDirty(true);
    toast.success("Image insérée : enregistrez le corps pour la conserver");
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: false }),
      TiptapLink.configure({ openOnClick: false, autolink: true, defaultProtocol: "https" }),
      InlineImage,
    ],
    content: savedDoc,
    editorProps: {
      attributes: {
        class: "min-h-[20rem] rounded-md border border-input bg-background px-4 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      },
    },
    onUpdate: () => setDirty(true),
  });

  async function runWorkflow(
    action: (id: string, version: number) => Promise<{ error?: string }>,
    success: string,
  ): Promise<void> {
    const result = await action(article.id, version);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(success);
    setDirty(false);
    router.refresh();
  }

  async function saveBody(): Promise<void> {
    if (!editor) return;
    const result = await updateArticleBodyAction({
      id: article.id,
      bodyJson: editor.getJSON(),
      expectedVersion: version,
    });
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Corps enregistré");
    setDirty(false);
    router.refresh();
  }

  async function uploadCover(file: File): Promise<void> {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await uploadMedia(form);
      const payload = (await response.json()) as { data?: { id: string }; error?: { message: string } };
      if (!response.ok || !payload.data) {
        toast.error(payload.error?.message ?? "Téléversement impossible");
        return;
      }
      setCoverId(payload.data.id);
      toast.success("Image téléversée : ajoutez un texte alternatif puis enregistrez");
    } catch {
      toast.error("Téléversement impossible : réessayez");
    } finally {
      setUploading(false);
    }
  }

  const editable = article.status === "DRAFT" || (article.status === "IN_REVIEW" && isAdmin);
  const slugLocked = article.firstPublishedAt !== null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Badge variant={STATUS_VARIANT[article.status]}>{STATUS_LABEL[article.status]}</Badge>
          <span className="text-sm text-muted-foreground">Version {version}</span>
          {dirty && (
            <span className="text-sm text-accent-foreground" role="status">
              Modifications non enregistrées
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {article.status === "DRAFT" && (
            <Button
              type="button"
              onClick={() => void runWorkflow(submitArticleAction, "Article soumis en relecture")}
            >
              Soumettre en relecture
            </Button>
          )}
          {article.status === "IN_REVIEW" && isAdmin && (
            <>
              <Button
                type="button"
                onClick={() => void runWorkflow(publishArticleAction, "Article publié")}
              >
                Publier
              </Button>
              <Button type="button" variant="outline" onClick={() => setReturnOpen(true)}>
                Retourner en brouillon
              </Button>
            </>
          )}
          {article.status === "PUBLISHED" && isAdmin && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void runWorkflow(archiveArticleAction, "Article retiré")}
            >
              Retirer de la publication
            </Button>
          )}
          {article.status === "ARCHIVED" && isAdmin && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void runWorkflow(reopenArticleAction, "Article rouvert en brouillon")}
            >
              Rouvrir en brouillon
            </Button>
          )}
          {article.status === "DRAFT" && isAdmin && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="destructive">Supprimer</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Supprimer ce brouillon ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Le brouillon sera définitivement supprimé. Les brouillons déjà publiés
                    s’archivent au lieu d’être supprimés.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      void deleteArticleAction(article.id).catch(() => toast.error("Suppression impossible"));
                    }}
                  >
                    Supprimer
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {returnOpen && (
        <div className="rounded-xl border bg-card p-5" role="dialog" aria-label="Motif du retour">
          <Label htmlFor="return-reason">Motif du retour (visible par l’auteur) *</Label>
          <Textarea
            id="return-reason"
            className="mt-2"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Ce qu'il faut corriger avant publication…"
          />
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              disabled={!reason.trim()}
              onClick={() => {
                void (async () => {
                  const result = await returnArticleAction(article.id, version, reason);
                  if (result.error) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success("Article retourné en brouillon");
                  setReturnOpen(false);
                  router.refresh();
                })();
              }}
            >
              Confirmer le retour
            </Button>
            <Button type="button" variant="ghost" onClick={() => setReturnOpen(false)}>
              Annuler
            </Button>
          </div>
        </div>
      )}

      {article.reviewReason && (
        <Alert role="status">
          <AlertDescription>
            <strong>Motif de l’administrateur :</strong> {article.reviewReason}
          </AlertDescription>
        </Alert>
      )}
      {settingsState.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{settingsState.error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Corps de l'article" className="min-w-0 space-y-3">
          <h2 className="font-display text-xl font-semibold">Corps</h2>
          {editor && <Toolbar editor={editor} />}
          <EditorContent editor={editor} aria-label="Éditeur de texte" />
          <MediaPicker media={mediaLibrary} onInsert={insertInlineImage} disabled={!editable || !editor} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void saveBody()} disabled={!editable || !editor}>
              Enregistrer le corps
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPreviewJson((editor?.getJSON() as TipTapDoc | undefined) ?? null)}
            >
              Prévisualiser
            </Button>
          </div>
          {!editable && (
            <p className="text-sm text-muted-foreground">
              Article publié ou archivé : retirez-le de la publication pour le modifier.
            </p>
          )}
          {previewJson && (
            <div className="rounded-xl border bg-card p-6" aria-label="Aperçu privé">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Aperçu privé — non publié
              </p>
              <ArticleBody doc={previewJson} />
            </div>
          )}
        </section>

        <aside aria-label="Réglages" className="space-y-5">
          <form
            action={settingsAction}
            onSubmit={() => {
              settingsSubmitted.current = true;
            }}
            className="space-y-4 rounded-xl border bg-card p-5"
          >
            <input type="hidden" name="id" value={article.id} />
            <input type="hidden" name="expectedVersion" value={version} />
            <input type="hidden" name="coverMediaId" value={coverId ?? ""} />
            <h2 className="font-display text-xl font-semibold">Réglages</h2>
            <div className="space-y-2">
              <Label htmlFor="title">Titre *</Label>
              <Input id="title" name="title" defaultValue={article.title} maxLength={150} disabled={!editable} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug {slugLocked ? "(figé après publication)" : "modifiable avant publication"}</Label>
              <Input id="slug" name="slug" defaultValue={article.slug} maxLength={160} disabled={!editable || slugLocked} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="excerpt">Chapô *</Label>
              <Textarea id="excerpt" name="excerpt" defaultValue={article.excerpt} maxLength={300} disabled={!editable} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="categoryId">Rubrique *</Label>
              <select
                id="categoryId"
                name="categoryId"
                defaultValue={article.categoryId}
                disabled={!editable}
                className="flex min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </div>
            <Separator />
            <div className="space-y-2">
              <Label htmlFor="coverAltText">Texte alternatif de la couverture *</Label>
              <Input
                id="coverAltText"
                name="coverAltText"
                defaultValue={cover?.altText ?? ""}
                maxLength={250}
                placeholder="Décrivez la photo pour les lecteurs qui ne la voient pas"
                disabled={!editable || !coverId}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="coverCredit">Crédit photo</Label>
              <Input
                id="coverCredit"
                name="coverCredit"
                defaultValue={cover?.credit ?? ""}
                maxLength={250}
                placeholder="© Nom du photographe"
                disabled={!editable || !coverId}
              />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label htmlFor="seoTitle">Titre SEO (60 recommandés)</Label>
              <Input id="seoTitle" name="seoTitle" defaultValue={article.seoTitle ?? ""} maxLength={120} disabled={!editable} />
              <Label htmlFor="seoDescription">Description SEO (160 recommandés)</Label>
              <Textarea id="seoDescription" name="seoDescription" defaultValue={article.seoDescription ?? ""} maxLength={300} disabled={!editable} />
            </div>
            {isAdmin && (
              <label className="flex items-center gap-2 text-sm">
                <input type="hidden" name="featured" value="off" />
                <input type="checkbox" name="featured" value="on" defaultChecked={article.featured} disabled={!editable} className="h-5 w-5" />
                Mettre en avant sur l’accueil
              </label>
            )}
            <Button type="submit" disabled={!editable || settingsPending} className="w-full">
              {settingsPending ? "Enregistrement…" : "Enregistrer les réglages"}
            </Button>
          </form>

          <div className="space-y-3 rounded-xl border bg-card p-5">
            <h2 className="font-display text-xl font-semibold">Couverture</h2>
            {coverId ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/media/${coverId}?t=${version}`}
                alt={cover?.altText ?? ""}
                className="aspect-video w-full rounded-md object-cover"
              />
            ) : (
              <p className="text-sm text-muted-foreground">Aucune couverture : téléversez une image JPEG, PNG ou WebP (5 Mo maximum).</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={!editable || uploading} asChild>
                <label className="cursor-pointer">
                  {uploading ? "Envoi…" : "Choisir une image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={!editable || uploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadCover(file);
                      event.target.value = "";
                    }}
                  />
                </label>
              </Button>
              {coverId && (
                <Button type="button" variant="ghost" disabled={!editable} onClick={() => setCoverId(null)}>
                  Retirer
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Pensez à enregistrer les réglages après un téléversement ou un retrait.
            </p>
          </div>

          {article.status === "PUBLISHED" && (
            <Button variant="outline" asChild className="w-full">
              <Link href={`/histoires/${article.slug}`} target="_blank" rel="noopener">
                Voir l’article public
              </Link>
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
