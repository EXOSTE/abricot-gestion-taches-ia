/**
 * Choix du fournisseur d'IA (côté serveur uniquement).
 *
 * Le cours recommande Mistral, « mais libre à vous d'utiliser le LLM de votre choix ».
 * Depuis novembre 2026, l'API Mistral n'est plus accessible sans crédit prépayé :
 * Google Gemini, qui propose une offre gratuite officielle, est donc le fournisseur par défaut.
 * Les deux passent par LlamaIndex.TS : le reste de la RAG ne change pas.
 *
 * Variable d'environnement AI_PROVIDER : "gemini" (par défaut) ou "mistral".
 */
import type { BaseEmbedding } from "@llamaindex/core/embeddings";
import type { LLM } from "@llamaindex/core/llms";
import {
  Gemini,
  GeminiEmbedding,
  type GEMINI_EMBEDDING_MODEL,
  type GEMINI_MODEL,
} from "@llamaindex/google";
import { MistralAI, MistralAIEmbedding } from "@llamaindex/mistral";

export type AiProvider = "gemini" | "mistral";

/** Modèles utilisés par la RAG : un LLM pour générer, un modèle d'embedding pour indexer */
export interface AiModels {
  provider: AiProvider;
  llm: LLM;
  embedModel: BaseEmbedding;
}

/** Température basse : des propositions cohérentes plutôt que créatives */
const TEMPERATURE = 0.3;

/*
 * Modèles Gemini. La liste intégrée à @llamaindex/google (types GEMINI_MODEL et
 * GEMINI_EMBEDDING_MODEL) date de mars 2026 : Google a depuis fermé ces modèles aux
 * nouveaux comptes et recommande gemini-3.5-flash-lite. L'API accepte tout nom de modèle,
 * on indique donc explicitement le type attendu pour ces deux noms plus récents.
 */
const GEMINI_LLM_MODEL = "gemini-3.5-flash-lite" as GEMINI_MODEL;
const GEMINI_EMBED_MODEL = "gemini-embedding-001" as GEMINI_EMBEDDING_MODEL;

/** Fournisseur configuré (Gemini si la variable est absente ou inconnue) */
export function getAiProvider(): AiProvider {
  return process.env.AI_PROVIDER === "mistral" ? "mistral" : "gemini";
}

/**
 * Crée le LLM et le modèle d'embedding du fournisseur configuré.
 * Renvoie null si la clé API correspondante n'est pas définie sur le serveur.
 */
export function createAiModels(): AiModels | null {
  const provider = getAiProvider();

  if (provider === "mistral") {
    const apiKey = process.env.MISTRAL_API_KEY;
    if (!apiKey) return null;
    return {
      provider,
      llm: new MistralAI({
        apiKey,
        model: "mistral-small-latest",
        temperature: TEMPERATURE,
      }),
      embedModel: new MistralAIEmbedding({ apiKey }),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return {
    provider,
    llm: new Gemini({
      apiKey,
      model: GEMINI_LLM_MODEL,
      temperature: TEMPERATURE,
    }),
    embedModel: new GeminiEmbedding({
      apiKey,
      model: GEMINI_EMBED_MODEL,
    }),
  };
}
