import { NextResponse } from "next/server";

import { auth } from "@/auth";

/**
 * Redirection d'accès uniquement : la vérification réelle (compte actif,
 * version de session) a lieu dans chaque layout et action serveur.
 */
export default auth((request) => {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/admin") && !request.auth?.user?.id) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*"],
};
