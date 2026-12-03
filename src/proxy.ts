/**
 * Proxy Next.js (anciennement « middleware ») : s'exécute avant chaque page.
 *
 * Vérification « optimiste » de la session, comme le recommande la doc Next :
 * on lit seulement le cookie (présence + date d'expiration du JWT), sans appel réseau.
 * La vraie vérification de la signature du JWT est faite par le backend à chaque requête
 * (s'il répond 401, la passerelle /api/backend efface le cookie).
 */
import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "abricot_session";

/** Pages accessibles uniquement connecté */
const PROTECTED_PREFIXES = ["/dashboard", "/projects", "/account"];
/** Pages réservées aux visiteurs non connectés */
const GUEST_ONLY_PATHS = ["/login", "/signup"];

/** Lit la date d'expiration (exp) contenue dans le JWT, sans vérifier la signature */
function isTokenStillValid(token: string): boolean {
  try {
    const payloadPart = token.split(".")[1];
    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64)) as { exp?: number };
    return typeof payload.exp === "number" && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const isLoggedIn = Boolean(token && isTokenStillValid(token));

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  // Visiteur non connecté sur une page protégée -> page de connexion
  if (isProtected && !isLoggedIn) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    if (token) response.cookies.delete(SESSION_COOKIE); // token expiré : on nettoie
    return response;
  }

  // Utilisateur déjà connecté sur connexion/inscription -> tableau de bord
  if (GUEST_ONLY_PATHS.includes(pathname) && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // La racine du site renvoie vers la bonne page selon l'état de connexion
  if (pathname === "/") {
    return NextResponse.redirect(
      new URL(isLoggedIn ? "/dashboard" : "/login", request.url),
    );
  }

  return NextResponse.next();
}

// Le proxy ne s'exécute pas sur les API, les fichiers statiques et les images
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images).*)"],
};
