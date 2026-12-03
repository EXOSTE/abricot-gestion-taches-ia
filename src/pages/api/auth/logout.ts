/**
 * POST /api/auth/logout
 * Supprime le cookie de session : le JWT n'est plus envoyé et les pages protégées
 * redirigent vers la connexion.
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { clearSessionCookie } from "@/lib/session";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, message: "Méthode non autorisée" });
  }
  clearSessionCookie(res);
  return res.status(200).json({ success: true, message: "Déconnexion réussie" });
}
