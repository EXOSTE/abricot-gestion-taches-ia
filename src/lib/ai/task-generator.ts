/**
 * Génération automatique de tâches par IA — pipeline RAG avec LlamaIndex.TS.
 * Le fournisseur (Gemini par défaut, ou Mistral) est choisi dans providers.ts.
 * Ce module ne s'exécute QUE côté serveur (API route) : la clé API n'atteint jamais le navigateur.
 *
 * Les 4 étapes de la RAG (Retrieval Augmented Generation), isolées pour être testées une à une :
 *  1. Chargement  : les tâches existantes du projet deviennent des « Documents » LlamaIndex ;
 *  2. Indexation  : chaque document est transformé en vecteur (modèle d'embedding)
 *                   et rangé dans un index vectoriel en mémoire ;
 *  3. Récupération: on retrouve les tâches les plus proches (sens) du prompt de l'utilisateur ;
 *  4. Génération  : le LLM reçoit le prompt + ces tâches similaires en contexte et renvoie
 *                   une liste de nouvelles tâches au format JSON.
 */
import { Document, Settings, VectorStoreIndex, MetadataMode } from "llamaindex";
import type { BaseEmbedding } from "@llamaindex/core/embeddings";
import type { GeneratedTask, Task } from "@/types/api";
import { createAiModels, type AiModels } from "./providers";

/** Nombre de tâches similaires injectées dans le contexte du LLM */
const SIMILAR_TASKS_COUNT = 5;
/** Nombre maximum de tâches proposées par l'IA */
const MAX_GENERATED_TASKS = 8;
/** Au-delà de ce délai, on abandonne et on affiche une erreur claire */
const AI_TIMEOUT_MS = 45_000;

const STATUS_LABELS: Record<Task["status"], string> = {
  TODO: "À faire",
  IN_PROGRESS: "En cours",
  DONE: "Terminée",
  CANCELLED: "Annulée",
};

/** Erreur « métier » avec un code HTTP et un message affichable à l'utilisateur */
export class AiGenerationError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    /** Erreur d'origine du fournisseur, gardée pour le journal serveur (jamais envoyée au client) */
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "AiGenerationError";
  }
}

/** Modèles du fournisseur configuré ; erreur explicite si la clé API est absente */
function getAiModels(): AiModels {
  const models = createAiModels();
  if (!models) {
    throw new AiGenerationError(
      "La génération par IA n'est pas configurée sur le serveur (clé API manquante).",
      500,
    );
  }
  return models;
}

/* ---------- Étape 1 : chargement ---------- */

/** Transforme chaque tâche existante en Document LlamaIndex (texte + métadonnées) */
export function tasksToDocuments(tasks: Task[]): Document[] {
  return tasks.map(
    (task) =>
      new Document({
        id_: task.id,
        text: `Tâche : ${task.title}\nDescription : ${task.description ?? "aucune"}`,
        metadata: { status: STATUS_LABELS[task.status] ?? task.status },
      }),
  );
}

/* ---------- Étapes 2 et 3 : indexation + récupération ---------- */

/**
 * Indexe les tâches du projet puis récupère celles qui ressemblent le plus au prompt.
 * Renvoie un texte prêt à être injecté dans le prompt du LLM.
 */
export async function retrieveSimilarTasks(
  prompt: string,
  tasks: Task[],
  embedModel: BaseEmbedding,
): Promise<string> {
  if (tasks.length === 0) return "Aucune tâche existante dans ce projet.";

  // Le modèle d'embedding transforme chaque texte (tâches et prompt) en vecteur de nombres.
  // Settings.withEmbedModel le limite à cet appel : pas de réglage global partagé entre requêtes.
  const results = await Settings.withEmbedModel(embedModel, async () => {
    const index = await VectorStoreIndex.fromDocuments(tasksToDocuments(tasks));
    const retriever = index.asRetriever({ similarityTopK: SIMILAR_TASKS_COUNT });
    return retriever.retrieve({ query: prompt });
  });

  return results
    .map(({ node }, i) => `${i + 1}. ${node.getContent(MetadataMode.LLM)}`)
    .join("\n\n");
}

/* ---------- Étape 4 : génération ---------- */

/** Consignes données au LLM : rôle, règles, format de sortie strict */
function buildSystemPrompt(): string {
  return [
    "Tu es l'assistant de gestion de projet de l'application Abricot.",
    "À partir de la demande de l'utilisateur, tu proposes des tâches concrètes et actionnables.",
    "Règles :",
    `- Propose entre 1 et ${MAX_GENERATED_TASKS} tâches, en français.`,
    "- Titre court (moins de 80 caractères), commençant par un verbe d'action.",
    "- Description d'une ou deux phrases expliquant ce qu'il faut faire.",
    "- Ne recrée pas une tâche qui existe déjà dans le projet ; complète-les plutôt.",
    "- Reprends le vocabulaire et le niveau de détail des tâches existantes.",
    'Réponds UNIQUEMENT avec un JSON de la forme {"tasks":[{"title":"...","description":"..."}]}.',
  ].join("\n");
}

function buildUserPrompt(prompt: string, projectName: string, context: string): string {
  return [
    `Projet : ${projectName}`,
    "Tâches existantes les plus proches de la demande (contexte récupéré par la RAG) :",
    context,
    "",
    `Demande de l'utilisateur : ${prompt}`,
  ].join("\n");
}

/** Extrait et valide la liste de tâches du texte renvoyé par le LLM */
export function parseGeneratedTasks(rawAnswer: string): GeneratedTask[] {
  // Le modèle peut entourer le JSON de ```json … ``` : on garde ce qui est entre { et }
  const start = rawAnswer.indexOf("{");
  const end = rawAnswer.lastIndexOf("}");
  if (start === -1 || end <= start) return [];

  try {
    const parsed = JSON.parse(rawAnswer.slice(start, end + 1)) as { tasks?: unknown };
    if (!Array.isArray(parsed.tasks)) return [];

    return parsed.tasks
      .filter(
        (item): item is { title: string; description?: unknown } =>
          typeof item === "object" && item !== null && typeof item.title === "string",
      )
      .map((item) => ({
        // Limites volontairement plus courtes que celles du backend (200 et 1000 caractères) : des tâches concises
        title: item.title.trim().slice(0, 100),
        description:
          typeof item.description === "string"
            ? item.description.trim().slice(0, 500)
            : "",
      }))
      .filter((task) => task.title.length >= 2)
      .slice(0, MAX_GENERATED_TASKS);
  } catch {
    return [];
  }
}

/** Rejette la promesse si l'IA met trop de temps à répondre */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new AiGenerationError("L'IA met trop de temps à répondre. Réessayez.", 504),
        ),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** Vrai pour une indisponibilité passagère du fournisseur (modèle surchargé, 503) */
function isTemporaryError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /\b(500|503)\b|UNAVAILABLE|overloaded|try again later/i.test(message);
}

/** Relance une seule fois, après une courte pause, si l'erreur est passagère */
async function retryOnceIfTemporary<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (!isTemporaryError(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return fn();
  }
}

/** Traduit les erreurs de l'API (Gemini ou Mistral) en messages compréhensibles */
function toAiGenerationError(error: unknown): AiGenerationError {
  if (error instanceof AiGenerationError) return error;
  const message = error instanceof Error ? error.message : String(error);
  // 429 = trop de requêtes ; 402 = budget/abonnement épuisé ou non configuré
  // Gemini : RESOURCE_EXHAUSTED ; Mistral : 402 (pas de crédit) ou 429
  if (
    /\b(429|402)\b|rate limit|quota|capacity|subscription|budget|RESOURCE_EXHAUSTED/i.test(
      message,
    )
  ) {
    return new AiGenerationError(
      "Le quota de l'IA est atteint pour le moment. Réessayez dans quelques minutes.",
      429,
      error,
    );
  }
  // Gemini : API_KEY_INVALID / PERMISSION_DENIED ; Mistral : 401
  if (
    /\b(401|403)\b|unauthori[sz]ed|API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(
      message,
    )
  ) {
    return new AiGenerationError(
      "La clé API de l'IA est invalide (configuration serveur).",
      502,
      error,
    );
  }
  return new AiGenerationError(
    "Le service d'IA est indisponible pour le moment. Réessayez plus tard.",
    503,
    error,
  );
}

/**
 * Point d'entrée : génère une liste de tâches pour un projet à partir d'un prompt libre.
 * @param prompt - description libre saisie par l'utilisateur
 * @param projectName - nom du projet (contexte)
 * @param existingTasks - tâches déjà présentes dans le projet (base de connaissance de la RAG)
 */
export async function generateTasks(
  prompt: string,
  projectName: string,
  existingTasks: Task[],
): Promise<GeneratedTask[]> {
  const { llm, embedModel } = getAiModels();

  try {
    return await withTimeout(
      (async () => {
        const context = await retrieveSimilarTasks(prompt, existingTasks, embedModel);

        const response = await retryOnceIfTemporary(() =>
          llm.chat({
            messages: [
              { role: "system", content: buildSystemPrompt() },
              { role: "user", content: buildUserPrompt(prompt, projectName, context) },
            ],
          }),
        );

        const tasks = parseGeneratedTasks(String(response.message.content));
        if (tasks.length === 0) {
          throw new AiGenerationError(
            "L'IA n'a pas pu proposer de tâches pour cette demande. Reformulez-la.",
            422,
          );
        }
        return tasks;
      })(),
      AI_TIMEOUT_MS,
    );
  } catch (error) {
    throw toAiGenerationError(error);
  }
}
