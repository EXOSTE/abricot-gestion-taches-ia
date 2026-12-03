/**
 * POST /api/auth/login
 * Transmet email + mot de passe au backend. Si les identifiants sont bons,
 * le JWT est placé dans un cookie httpOnly et seul le profil est renvoyé au navigateur.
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

  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "L'email et le mot de passe sont requis." });
  }

  const { status, body } = await callBackend<{ user: User; token: string }>(
    "/auth/login",
    {
      method: "POST",
      body: { email: email.trim(), password },
    },
  );

  // Mauvais identifiants ou compte inexistant : le backend renvoie volontairement
  // le même message dans les deux cas (on ne révèle pas si l'email existe).
  if (!body.success || !body.data) {
    return res.status(status).json({ success: false, message: body.message });
  }

  setSessionCookie(res, body.data.token);
  return res
    .status(200)
    .json({ success: true, message: body.message, data: { user: body.data.user } });
}
