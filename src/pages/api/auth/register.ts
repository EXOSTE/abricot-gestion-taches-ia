/**
 * POST /api/auth/register
 * Crée le compte via le backend puis connecte directement l'utilisateur
 * (le JWT renvoyé est stocké dans le cookie httpOnly).
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { callBackend } from "@/lib/backend";
import { setSessionCookie } from "@/lib/session";
import type { User } from "@/types/api";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, message: "Méthode non autorisée" });
  }

  const { email, password, name } = req.body ?? {};
  const { status, body } = await callBackend<{ user: User; token: string }>(
    "/auth/register",
    { method: "POST", body: { email, password, name } },
  );

  if (!body.success || !body.data) {
    // On renvoie aussi le détail des erreurs de validation (mot de passe trop faible, etc.)
    return res
      .status(status)
      .json({ success: false, message: body.message, data: body.data });
  }

  setSessionCookie(res, body.data.token);
  return res
    .status(201)
    .json({ success: true, message: body.message, data: { user: body.data.user } });
}
