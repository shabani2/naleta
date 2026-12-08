import Link from "next/link";
import { ArrowLeft, Clapperboard, FileText, UsersRound } from "lucide-react";
import styles from "./editorial-workspace.module.css";

export const editorialKinds = {
  articles: { plural: "Articles", singular: "Article", action: "Créer un article", icon: FileText },
  portraits: { plural: "Portraits", singular: "Portrait", action: "Créer un portrait", icon: UsersRound },
  videos: { plural: "Vidéos", singular: "Vidéo", action: "Créer une vidéo", icon: Clapperboard },
} as const;

type EditorKind = keyof typeof editorialKinds;
export function WorkspaceHeading({ title, kicker = "Espace rédaction", description, children }: {
  title: string; kicker?: string; description?: string; children?: React.ReactNode;
}) {
  return <header className={styles.pageHeading}>
    <div className="min-w-0">
      <p className={styles.eyebrow}>{kicker}</p>
      <h1 className={styles.title}>{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>}
    </div>
    {children}
  </header>;
}

export function EditorialSwitch({ current, isNew = false }: { current: EditorKind; isNew?: boolean }) {
  return <nav aria-label={isNew ? "Type de contenu à créer" : "Catalogues de la rédaction"} className={styles.switch}>
    {Object.entries(editorialKinds).map(([kind, { icon: Icon, plural, singular }]) => (
      <Link key={kind} href={`/admin/${kind}${isNew ? "/nouveau" : ""}`} aria-current={kind === current ? "page" : undefined}>
        <Icon className="size-4 shrink-0" aria-hidden="true" />{isNew ? singular : plural}
      </Link>
    ))}
  </nav>;
}

export function EditorBack({ kind }: { kind: EditorKind }) {
  return <Link href={`/admin/${kind}`} className={styles.back}><ArrowLeft className="size-4" aria-hidden="true" />Retour à la liste</Link>;
}

export function EditorialCreation({ kind, children }: { kind: EditorKind; children: React.ReactNode }) {
  const help = {
    articles: "Rédigez le texte et ajoutez une couverture avant la relecture.",
    portraits: "Complétez le parcours et vérifiez l’accord de la personne avant publication.",
    videos: "Complétez les informations de la vidéo et vérifiez sa source.",
  };
  return <div className={styles.createLayout}>
    <div className={styles.createForm}>{children}</div>
    <aside className={styles.workflow} aria-label="Étapes éditoriales">
      <h2 className={styles.panelTitle}>Après le brouillon</h2>
      <ol>
        <li>{help[kind]}</li>
        <li>Soumettez le contenu à la relecture.</li>
        <li>Un administrateur peut ensuite le publier.</li>
      </ol>
    </aside>
  </div>;
}
