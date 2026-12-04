"use client";

import { uploadMedia } from "@/features/media/upload-client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TiptapLink from "@tiptap/extension-link";
import { toast } from "sonner";

import {
  archiveVideoAction,
  deleteVideoAction,
  publishVideoAction,
  reopenVideoAction,
  returnVideoAction,
  setVideoArticlesAction,
  setVideoPortraitsAction,
  submitVideoAction,
  updateVideoAction,
  updateVideoBodyAction,
} from "@/features/videos/actions";
import { normalizeVideoUrl } from "@/features/videos/provider";
import { ArticleBody } from "@/components/editorial/article-body";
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

export interface EditorVideo {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  descriptionJson: unknown;
  provider: "YOUTUBE" | "VIMEO";
  providerVideoId: string;
  sourceUrl: string;
  durationSeconds: number | null;
  transcript: string | null;
  thumbnailMediaId: string | null;
  categoryId: string;
  status: "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED";
  version: number;
  featured: boolean;
  firstPublishedAt: Date | string | null;
  reviewReason: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

interface LinkedContent {
  id: string;
  title: string;
  slug: string;
  status: string;
}

const STATUS_LABEL: Record<EditorVideo["status"], string> = {
  DRAFT: "Brouillon",
  IN_REVIEW: "En relecture",
  PUBLISHED: "Publié",
  ARCHIVED: "Archivé",
};

const STATUS_VARIANT: Record<EditorVideo["status"], "secondary" | "default" | "success" | "outline"> = {
  DRAFT: "secondary",
  IN_REVIEW: "default",
  PUBLISHED: "success",
  ARCHIVED: "outline",
};

const initialState = {};

function Toolbar({ editor }: { editor: ReturnType<typeof useEditor> }): React.JSX.Element | null {
  if (!editor) return null;
  const items = [
    { label: "Gras", active: editor.isActive("bold"), action: () => editor.chain().focus().toggleBold().run() },
    { label: "Italique", active: editor.isActive("italic"), action: () => editor.chain().focus().toggleItalic().run() },
    { label: "Titre 2", active: editor.isActive("heading", { level: 2 }), action: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Titre 3", active: editor.isActive("heading", { level: 3 }), action: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: "Liste à puces", active: editor.isActive("bulletList"), action: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Liste numérotée", active: editor.isActive("orderedList"), action: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "Citation", active: editor.isActive("blockquote"), action: () => editor.chain().focus().toggleBlockquote().run() },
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

export function VideoEditor({
  video,
  categories,
  cover,
  isAdmin,
  linkedArticles,
  linkedPortraits,
  candidateArticles,
  candidatePortraits,
}: {
  video: EditorVideo;
  categories: { id: string; name: string }[];
  cover: CoverInfo | null;
  isAdmin: boolean;
  linkedArticles: LinkedContent[];
  linkedPortraits: LinkedContent[];
  candidateArticles: LinkedContent[];
  candidatePortraits: LinkedContent[];
}): React.JSX.Element {
  const router = useRouter();
  const version = video.version;
  const [settingsState, settingsAction, settingsPending] = useActionState<Awaited<ReturnType<typeof updateVideoAction>>, FormData>(updateVideoAction, initialState);
  const [previewJson, setPreviewJson] = useState<TipTapDoc | null>(null);
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [coverId, setCoverId] = useState<string | null>(video.thumbnailMediaId);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [linkedArticleIds, setLinkedArticleIds] = useState<string[]>(linkedArticles.map((a) => a.id));
  const [linkedPortraitIds, setLinkedPortraitIds] = useState<string[]>(linkedPortraits.map((p) => p.id));
  const [linksPending, setLinksPending] = useState(false);
  const settingsSubmitted = useRef(false);
  const savedDoc = useMemo(() => video.descriptionJson as TipTapDoc, [video.descriptionJson]);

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

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: false }),
      TiptapLink.configure({ openOnClick: false, autolink: true, defaultProtocol: "https" }),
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
    const result = await action(video.id, version);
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
    const result = await updateVideoBodyAction({
      id: video.id,
      descriptionJson: editor.getJSON(),
      expectedVersion: version,
    });
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Description enregistrée");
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
      toast.success("Miniature téléversée : ajoutez un texte alternatif puis enregistrez");
    } catch {
      toast.error("Téléversement impossible : réessayez");
    } finally {
      setUploading(false);
    }
  }

  async function saveLinks(): Promise<void> {
    setLinksPending(true);
    try {
      // Chaque enregistrement incrémente la version de 1 : appels séquentiels.
      const articlesResult = await setVideoArticlesAction(video.id, linkedArticleIds, version);
      if (articlesResult.error) {
        toast.error(articlesResult.error);
        return;
      }
      const portraitsResult = await setVideoPortraitsAction(video.id, linkedPortraitIds, version + 1);
      if (portraitsResult.error) {
        toast.error(portraitsResult.error);
        return;
      }
      toast.success("Contenus liés enregistrés");
      router.refresh();
    } finally {
      setLinksPending(false);
    }
  }

  const editable = video.status === "DRAFT" || (video.status === "IN_REVIEW" && isAdmin);
  const slugLocked = video.firstPublishedAt !== null;
  const sourcePreview = normalizeVideoUrl(video.sourceUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Badge variant={STATUS_VARIANT[video.status]}>{STATUS_LABEL[video.status]}</Badge>
          <span className="text-sm text-muted-foreground">Version {version}</span>
          {dirty && (
            <span className="text-sm text-accent-foreground" role="status">
              Modifications non enregistrées
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {video.status === "DRAFT" && (
            <Button
              type="button"
              onClick={() => void runWorkflow(submitVideoAction, "Vidéo soumise en relecture")}
            >
              Soumettre en relecture
            </Button>
          )}
          {video.status === "IN_REVIEW" && isAdmin && (
            <>
              <Button
                type="button"
                onClick={() => void runWorkflow(publishVideoAction, "Vidéo publiée")}
              >
                Publier
              </Button>
              <Button type="button" variant="outline" onClick={() => setReturnOpen(true)}>
                Retourner en brouillon
              </Button>
            </>
          )}
          {video.status === "PUBLISHED" && isAdmin && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void runWorkflow(archiveVideoAction, "Vidéo retirée")}
            >
              Retirer de la publication
            </Button>
          )}
          {video.status === "ARCHIVED" && isAdmin && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void runWorkflow(reopenVideoAction, "Vidéo rouverte en brouillon")}
            >
              Rouvrir en brouillon
            </Button>
          )}
          {video.status === "DRAFT" && isAdmin && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="destructive">Supprimer</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Supprimer ce brouillon ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Le brouillon sera définitivement supprimé. Les vidéos déjà publiées
                    s’archivent au lieu d’être supprimées.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      void deleteVideoAction(video.id).catch(() => toast.error("Suppression impossible"));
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
                  const result = await returnVideoAction(video.id, version, reason);
                  if (result.error) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success("Vidéo retournée en brouillon");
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

      {video.reviewReason && (
        <Alert role="status">
          <AlertDescription>
            <strong>Motif de l’administrateur :</strong> {video.reviewReason}
          </AlertDescription>
        </Alert>
      )}
      {settingsState.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{settingsState.error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Description de la vidéo" className="min-w-0 space-y-3">
          <h2 className="font-display text-xl font-semibold">Description</h2>
          {editor && <Toolbar editor={editor} />}
          <EditorContent editor={editor} aria-label="Éditeur de texte" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void saveBody()} disabled={!editable || !editor}>
              Enregistrer la description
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
              Vidéo publiée ou archivée : retirez-la de la publication pour la modifier.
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

          <section aria-label="Histoires liées" className="space-y-3 pt-4">
            <h2 className="font-display text-xl font-semibold">Histoires liées</h2>
            <p className="text-sm text-muted-foreground">
              Visible publiquement seulement si la vidéo et l’histoire sont publiées.
            </p>
            {candidateArticles.length > 0 ? (
              <ul className="space-y-2">
                {candidateArticles.map((article) => (
                  <li key={article.id} className="flex items-start gap-2 rounded-md border bg-card p-3">
                    <input
                      type="checkbox"
                      id={`link-article-${article.id}`}
                      checked={linkedArticleIds.includes(article.id)}
                      disabled={!editable || linksPending}
                      onChange={(event) => {
                        setLinkedArticleIds((current) =>
                          event.target.checked
                            ? [...current, article.id]
                            : current.filter((id) => id !== article.id),
                        );
                      }}
                      className="mt-1 h-5 w-5"
                    />
                    <label htmlFor={`link-article-${article.id}`} className="text-sm">
                      <span className="block font-medium">{article.title}</span>
                      <span className="text-muted-foreground">{article.status} · /{article.slug}</span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucune histoire disponible : créez d’abord un article.
              </p>
            )}
          </section>

          <section aria-label="Portraits liés" className="space-y-3 pt-2">
            <h2 className="font-display text-xl font-semibold">Portraits liés</h2>
            <p className="text-sm text-muted-foreground">
              Visible publiquement seulement si la vidéo et le portrait sont publiés.
            </p>
            {candidatePortraits.length > 0 ? (
              <ul className="space-y-2">
                {candidatePortraits.map((portrait) => (
                  <li key={portrait.id} className="flex items-start gap-2 rounded-md border bg-card p-3">
                    <input
                      type="checkbox"
                      id={`link-portrait-${portrait.id}`}
                      checked={linkedPortraitIds.includes(portrait.id)}
                      disabled={!editable || linksPending}
                      onChange={(event) => {
                        setLinkedPortraitIds((current) =>
                          event.target.checked
                            ? [...current, portrait.id]
                            : current.filter((id) => id !== portrait.id),
                        );
                      }}
                      className="mt-1 h-5 w-5"
                    />
                    <label htmlFor={`link-portrait-${portrait.id}`} className="text-sm">
                      <span className="block font-medium">{portrait.title}</span>
                      <span className="text-muted-foreground">{portrait.status} · /{portrait.slug}</span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucun portrait disponible : créez d’abord un portrait.
              </p>
            )}
            <Button type="button" variant="outline" onClick={() => void saveLinks()} disabled={!editable || linksPending}>
              {linksPending ? "Enregistrement…" : "Enregistrer les liaisons"}
            </Button>
          </section>
        </section>

        <aside aria-label="Réglages" className="space-y-5">
          <form
            action={settingsAction}
            onSubmit={() => {
              settingsSubmitted.current = true;
            }}
            className="space-y-4 rounded-xl border bg-card p-5"
          >
            <input type="hidden" name="id" value={video.id} />
            <input type="hidden" name="expectedVersion" value={version} />
            <input type="hidden" name="thumbnailMediaId" value={coverId ?? ""} />
            <h2 className="font-display text-xl font-semibold">Réglages</h2>
            <div className="space-y-2">
              <Label htmlFor="title">Titre *</Label>
              <Input id="title" name="title" defaultValue={video.title} maxLength={150} disabled={!editable} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug {slugLocked ? "(figé après publication)" : "modifiable avant publication"}</Label>
              <Input id="slug" name="slug" defaultValue={video.slug} maxLength={160} disabled={!editable || slugLocked} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="excerpt">Chapô *</Label>
              <Textarea id="excerpt" name="excerpt" defaultValue={video.excerpt} maxLength={300} disabled={!editable} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sourceUrl">Lien YouTube ou Vimeo *</Label>
              <Input
                id="sourceUrl"
                name="sourceUrl"
                defaultValue={video.sourceUrl}
                maxLength={2048}
                inputMode="url"
                disabled={!editable}
              />
              <p className="text-xs text-muted-foreground">
                Fournisseur détecté : {video.provider === "YOUTUBE" ? "YouTube" : "Vimeo"}
                {sourcePreview ? "" : " (lien actuel non reconnu : corrigez-le)"}.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="categoryId">Rubrique *</Label>
              <select
                id="categoryId"
                name="categoryId"
                defaultValue={video.categoryId}
                disabled={!editable}
                className="flex min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="durationSeconds">Durée (secondes)</Label>
              <Input
                id="durationSeconds"
                name="durationSeconds"
                defaultValue={video.durationSeconds ?? ""}
                inputMode="numeric"
                disabled={!editable}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="transcript">Transcription (accessibilité)</Label>
              <Textarea
                id="transcript"
                name="transcript"
                defaultValue={video.transcript ?? ""}
                rows={4}
                maxLength={20000}
                disabled={!editable}
              />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label htmlFor="thumbnailAltText">Texte alternatif de la miniature</Label>
              <Input
                id="thumbnailAltText"
                name="thumbnailAltText"
                defaultValue={cover?.altText ?? ""}
                maxLength={250}
                placeholder="Décrivez la miniature pour les lecteurs qui ne la voient pas"
                disabled={!editable || !coverId}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="thumbnailCredit">Crédit miniature</Label>
              <Input
                id="thumbnailCredit"
                name="thumbnailCredit"
                defaultValue={cover?.credit ?? ""}
                maxLength={250}
                placeholder="© Nom du créateur"
                disabled={!editable || !coverId}
              />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label htmlFor="seoTitle">Titre SEO (60 recommandés)</Label>
              <Input id="seoTitle" name="seoTitle" defaultValue={video.seoTitle ?? ""} maxLength={120} disabled={!editable} />
              <Label htmlFor="seoDescription">Description SEO (160 recommandés)</Label>
              <Textarea id="seoDescription" name="seoDescription" defaultValue={video.seoDescription ?? ""} maxLength={300} disabled={!editable} />
            </div>
            {isAdmin && (
              <label className="flex items-center gap-2 text-sm">
                <input type="hidden" name="featured" value="off" />
                <input type="checkbox" name="featured" value="on" defaultChecked={video.featured} disabled={!editable} className="h-5 w-5" />
                Mettre en avant sur l’accueil
              </label>
            )}
            <Button type="submit" disabled={!editable || settingsPending} className="w-full">
              {settingsPending ? "Enregistrement…" : "Enregistrer les réglages"}
            </Button>
          </form>

          <div className="space-y-3 rounded-xl border bg-card p-5">
            <h2 className="font-display text-xl font-semibold">Miniature 16:9</h2>
            {coverId ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/media/${coverId}?t=${version}`}
                alt={cover?.altText ?? ""}
                className="aspect-video w-full rounded-md object-cover"
              />
            ) : (
              <p className="text-sm text-muted-foreground">Aucune miniature : téléversez une image JPEG, PNG ou WebP (5 Mo maximum). Sans miniature, la liste affiche un visuel neutre.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={!editable || uploading} asChild>
                <label className="cursor-pointer">
                  {uploading ? "Envoi…" : "Choisir une miniature"}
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

          {video.status === "PUBLISHED" && (
            <Button variant="outline" asChild className="w-full">
              <Link href={`/videos/${video.slug}`} target="_blank" rel="noopener">
                Voir la vidéo publique
              </Link>
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
