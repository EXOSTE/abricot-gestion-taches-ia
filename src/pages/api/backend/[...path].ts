/**
 * /api/backend/* : passerelle (proxy) entre le navigateur et le backend Abricot.
 *
 * Exemple : GET /api/backend/projects  ->  GET http://localhost:8000/projects
 * Le JWT est lu dans le cookie httpOnly et ajouté dans l'en-tête Authorization.
 * Ainsi le token n'est jamais accessible au JavaScript du navigateur.
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { callBackend } from "@/lib/backend";
import { clearSessionCookie, getSessionToken, SESSION_ERROR } from "@/lib/session";

/** Seules les ressources réellement utilisées par l'interface sont relayées */
const ALLOWED_ROOTS = ["auth", "projects", "dashboard", "users"];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = getSessionToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Session expirée, reconnectez-vous.",
      error: SESSION_ERROR,
    });
  }

  const segments = Array.isArray(req.query.path) ? req.query.path : [];
  if (segments.length === 0 || !ALLOWED_ROOTS.includes(segments[0])) {
    return res.status(404).json({ success: false, message: "Ressource introuvable" });
  }

  // Reconstruit le chemin (segments encodés) et la chaîne de requête éventuelle (?query=…)
  const path = "/" + segments.map(encodeURIComponent).join("/");
  const queryIndex = req.url?.indexOf("?") ?? -1;
  const search = queryIndex >= 0 ? req.url!.slice(queryIndex) : "";

  const { status, body } = await callBackend(path + search, {
    method: req.method,
    token,
    body: ["POST", "PUT", "PATCH"].includes(req.method ?? "") ? req.body : undefined,
  });

  // Token invalide ou expiré : on efface le cookie pour forcer une reconnexion propre.
  // (Un 401 « mot de passe actuel incorrect » ne doit PAS déconnecter l'utilisateur.)
  if (status === 401 && body.error === SESSION_ERROR) clearSessionCookie(res);

  return res.status(status).json(body);
}
