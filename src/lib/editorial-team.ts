export interface EditorialMember {
  /** Identifiant stable de la fiche, sans lien avec un compte interne. */
  id: string;
  name: string;
  role: string;
  bio?: string;
  location?: string;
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

const previewEditorialTeam: readonly EditorialMember[] = [
  { id: "apercu-aline", name: "Aline Bahati", role: "Rédactrice en chef", location: "Goma · Nord-Kivu", bio: "Elle coordonne les sujets et accompagne la vérification des récits. Elle s’intéresse aux initiatives locales qui offrent des réponses concrètes aux difficultés du quotidien.", photo: "/equipe/aline.webp", approvedForPublication: false },
  { id: "apercu-joel", name: "Joël Kambale", role: "Reporteur de terrain", location: "Butembo · Nord-Kivu", bio: "Il suit les parcours d’artisans, de coopératives et de petites entreprises. Sur le terrain, il recueille les témoignages et les replace dans leur contexte.", photo: "/equipe/joel.webp", approvedForPublication: false },
  { id: "apercu-eunice", name: "Eunice Nabintu", role: "Productrice audiovisuelle", location: "Bukavu · Sud-Kivu", bio: "Elle prépare et monte les portraits vidéo. Elle veille à ce que les images et le son permettent de comprendre un métier, un lieu ou une initiative.", photo: "/equipe/eunice.webp", approvedForPublication: false },
  { id: "apercu-patrick", name: "Patrick Mumbere", role: "Éditeur numérique", location: "Beni · Nord-Kivu", bio: "Il adapte les récits et leurs visuels pour le web, sans perdre le fil de l’histoire. Il porte une attention particulière à la lecture sur téléphone et aux connexions lentes.", photo: "/equipe/patrick.webp", approvedForPublication: false },
  { id: "apercu-nadine", name: "Nadine Furaha", role: "Responsable communauté et partenariats", location: "Uvira · Sud-Kivu", bio: "Elle fait le lien avec les lecteurs et les contributeurs. Elle oriente les propositions vers la rédaction et ouvre le dialogue avec les collectifs locaux et la diaspora.", photo: "/equipe/nadine.webp", approvedForPublication: false },
];

export function getEditorialTeamPresentation(environment: string): { members: readonly EditorialMember[]; isPreview: boolean } {
  const members = getPublicEditorialTeam();
  const isPreview = environment === "staging" && members.length === 0;
  return { members: isPreview ? previewEditorialTeam : members, isPreview };
}
