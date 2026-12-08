"use server";

import { cookies } from "next/headers";
import { isLanguage, languageCookie } from "./language";

export async function changeReadingLanguage(form: FormData): Promise<void> {
  const language = form.get("language");
  if (!isLanguage(language)) return;
  (await cookies()).set(languageCookie, language, {
    path: "/", sameSite: "lax", httpOnly: true,
    secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365,
  });
}
