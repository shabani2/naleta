import { Globe2 } from "lucide-react";
import { changeReadingLanguage } from "./actions";
import { languageNames, languages, publicCopy, type Language } from "./language";

export function ReadingLanguageControl({ language }: { language: Language }) {
  return (
    <details className="relative shrink-0">
      <summary aria-label={publicCopy[language].language} className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-md px-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:bg-white/20 focus-visible:underline focus-visible:underline-offset-4 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <Globe2 aria-hidden="true" className="h-4 w-4" /><span>{language.toUpperCase()}</span>
      </summary>
      <form action={changeReadingLanguage} aria-label={publicCopy[language].language} className="absolute right-0 top-full z-50 mt-2 grid min-w-36 gap-1 rounded-md border bg-card p-2 text-card-foreground shadow-lg">
        {languages.map((value) => (
          <button key={value} type="submit" name="language" value={value}
            lang={value} aria-pressed={language === value} className="min-h-10 rounded-md px-3 text-left text-sm hover:bg-muted aria-pressed:font-bold">
            {languageNames[value]}
          </button>
        ))}
      </form>
    </details>
  );
}

export function SourceLanguageField({ language }: { language: Language }) {
  return <div className="space-y-2">
    <label htmlFor="sourceLanguage" className="text-sm font-medium">Langue du contenu source</label>
    <select id="sourceLanguage" name="sourceLanguage" defaultValue={language} className="min-h-11 w-full rounded-md border bg-background px-3 text-sm">
      {languages.map((value) => <option key={value} value={value} lang={value}>{languageNames[value]}</option>)}
    </select>
  </div>;
}
