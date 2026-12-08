export const languages = ["fr", "en", "sw"] as const;
export type Language = (typeof languages)[number];
export const defaultLanguage: Language = "fr";
export const languageCookie = "naleta_language";

export const languageNames: Record<Language, string> = { fr: "Français", en: "English", sw: "Kiswahili" };
export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (languages as readonly string[]).includes(value);
}
export function languageOrDefault(value: unknown): Language {
  return isLanguage(value) ? value : defaultLanguage;
}

export const publicCopy = {
  fr: { contact: "Contact", about: "À propos", team: "Notre équipe", language: "Langue de lecture", home: "Accueil", stories: "Histoires", portraits: "Portraits", videos: "Vidéos", auto: "Traduction automatique", fallback: "Traduction indisponible. Le texte original est affiché.", original: "Texte original", allStories: "Toutes les histoires", transcript: "Transcription" },
  en: { contact: "Contact", about: "About us", team: "Our team", language: "Reading language", home: "Home", stories: "Stories", portraits: "Profiles", videos: "Videos", auto: "Machine translation", fallback: "Translation unavailable. The original is shown.", original: "Original text", allStories: "All stories", transcript: "Transcript" },
  sw: { contact: "Wasiliana nasi", about: "Kuhusu sisi", team: "Timu yetu", language: "Lugha ya kusoma", home: "Mwanzo", stories: "Hadithi", portraits: "Wasifu", videos: "Video", auto: "Tafsiri ya kiotomatiki", fallback: "Tafsiri haipatikani. Maandishi asilia yanaonyeshwa.", original: "Maandishi asilia", allStories: "Hadithi zote", transcript: "Nakala ya mazungumzo" },
} as const;
