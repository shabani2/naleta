import { cookies } from "next/headers";
import { languageCookie, languageOrDefault } from "./language";

export async function readingLanguage() {
  return languageOrDefault((await cookies()).get(languageCookie)?.value);
}
