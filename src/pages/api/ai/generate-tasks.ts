/**
 * POST /api/ai/generate-tasks   body : { projectId: string, prompt: string }
 *
 * Route serveur de la fonctionnalité IA :
 * 1. vérifie la session (cookie httpOnly) ;
 * 2. récupère le projet et ses tâches via le backend (ce qui vérifie aussi que
 *    l'utilisateur est bien membre du projet : sinon le backend répond 403) ;
 * 3. lance la RAG (LlamaIndex + Mistral) et renvoie les tâches proposées.
 * Les tâches ne sont PAS enregistrées ici : l'utilisateur les relit et les modifie d'abord.
 */
import type { NextApiRequest, NextApiResponse } from "next";
import { callBackend } from "@/lib/backend";
import { getSessionToken, SESSION_ERROR } from "@/lib/session";
import { AiGenerationError, generateTasks } from "@/lib/ai/task-generator";
import type { Project, Task } from "@/types/api";

/** Longueur maximale du prompt (évite les abus et les coûts inutiles) */
const MAX_PROMPT_LENGTH = 1000;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, message: "Méthode non autorisée" });
  }

  const token = getSessionToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Session expirée, reconnectez-vous.",
      error: SESSION_ERROR,
    });
  }

  const { projectId, prompt } = req.body ?? {};
  if (typeof projectId !== "string" || !projectId) {
    return res.status(400).json({ success: false, message: "Projet manquant." });
  }
  if (typeof prompt !== "string" || prompt.trim().length < 3) {
    return res
      .status(400)
      .json({ success: false, message: "Décrivez en quelques mots les tâches à créer." });
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `La demande ne doit pas dépasser ${MAX_PROMPT_LENGTH} caractères.`,
    });
  }

  // Projet + tâches existantes (le backend contrôle les droits d'accès)
  const id = encodeURIComponent(projectId);
  const [projectResult, tasksResult] = await Promise.all([
    callBackend<{ project: Project }>(`/projects/${id}`, { token }),
    callBackend<{ tasks: Task[] }>(`/projects/${id}/tasks`, { token }),
  ]);
  if (!projectResult.body.success || !projectResult.body.data) {
    return res.status(projectResult.status).json(projectResult.body);
  }
  if (!tasksResult.body.success || !tasksResult.body.data) {
    return res.status(tasksResult.status).json(tasksResult.body);
  }

  try {
    const tasks = await generateTasks(
      prompt.trim(),
      projectResult.body.data.project.name,
      tasksResult.body.data.tasks,
    );
    return res
      .status(200)
      .json({ success: true, message: "Tâches générées", data: { tasks } });
  } catch (error) {
    const aiError =
      error instanceof AiGenerationError
        ? error
        : new AiGenerationError("Erreur inattendue lors de la génération.", 500);
    // Journal côté serveur uniquement : message affiché + cause d'origine (jamais la clé)
    const cause = aiError.cause instanceof Error ? aiError.cause.message : aiError.cause;
    console.error(
      "[IA] génération de tâches :",
      aiError.message,
      cause ? `| cause : ${String(cause).slice(0, 300)}` : "",
    );
    return res.status(aiError.status).json({ success: false, message: aiError.message });
  }
}
