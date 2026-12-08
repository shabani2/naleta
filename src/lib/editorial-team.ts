export interface EditorialMember {
  /** Identifiant stable de la fiche, sans lien avec un compte interne. */
  id: string;
  name: string;
  role: string;
  bio?: string;
  /** Image locale approuvée, sous /equipe/. */
  photo?: `/equipe/${string}`;
  /** N’ajouter cette valeur qu’après validation de la fiche et de sa diffusion. */
  approvedForPublication: boolean;
}

// Ne pas déduire cette liste des comptes internes ou des portraits publiés.
const editorialTeam: readonly EditorialMember[] = [];

export function getPublicEditorialTeam(): EditorialMember[] {
  return editorialTeam.filter((member) => member.approvedForPublication);
}
