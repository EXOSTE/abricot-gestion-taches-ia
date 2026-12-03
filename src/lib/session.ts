/**
 * Gestion de la session côté serveur (API routes Next uniquement).
 *
 * Le JWT renvoyé par le backend est stocké dans un cookie httpOnly :
 * - httpOnly : le JavaScript du navigateur ne peut pas le lire (protection contre le vol par XSS) ;
 * - sameSite "lax" : le cookie n'est pas envoyé par les requêtes provenant d'autres sites (CSRF) ;
 * - secure en production : le cookie ne circule qu'en HTTPS.
 * Le token n'est donc jamais exposé au code client ni au localStorage.
 */
import { parse, serialize } from "cookie";
import type { IncomingMessage } from "http";
import type { NextApiResponse } from "next";

/** Code d'erreur du backend pour un token absent, invalide ou expiré */
export const SESSION_ERROR = "Authentication failed";

/** Nom du cookie qui contient le JWT */
export const SESSION_COOKIE = "abricot_session";

/** Durée de vie alignée sur celle du JWT du backend (7 jours) */
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

/** URL du backend, lue uniquement côté serveur (jamais envoyée au navigateur) */
export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

/** Dépose le cookie de session après une connexion ou une inscription réussie */
export function setSessionCookie(res: NextApiResponse, token: string): void {
  res.setHeader(
    "Set-Cookie",
    serialize(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    }),
  );
}

/** Supprime le cookie de session (déconnexion ou token expiré) */
export function clearSessionCookie(res: NextApiResponse): void {
  res.setHeader(
    "Set-Cookie",
    serialize(SESSION_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    }),
  );
}

/** Lit le JWT depuis les cookies de la requête entrante */
export function getSessionToken(req: IncomingMessage): string | undefined {
  const cookies = parse(req.headers.cookie ?? "");
  return cookies[SESSION_COOKIE] || undefined;
}
