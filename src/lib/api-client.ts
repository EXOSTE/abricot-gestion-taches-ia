/**
 * Client HTTP utilisé par les composants (côté navigateur).
 * Toutes les requêtes passent par les API routes de Next (/api/...) :
 * le cookie httpOnly est envoyé automatiquement par le navigateur (même origine).
 */
import Router from "next/router";
import type { ApiResponse } from "@/types/api";

/** Erreur renvoyée par l'API, avec le statut HTTP et un message affichable */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Appelle une route /api et renvoie directement le champ `data` de la réponse.
 * Si la session a expiré (401 « Authentication failed »), on renvoie l'utilisateur
 * vers la page de connexion. Les autres 401 (ex. mot de passe actuel incorrect) sont
 * de simples erreurs affichées dans le formulaire.
 */
export async function apiRequest<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? "GET",
      headers:
        options.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError("Connexion impossible. Vérifiez votre réseau.", 0);
  }

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (
    response.status === 401 &&
    payload?.error === "Authentication failed" &&
    !path.startsWith("/api/auth/")
  ) {
    void Router.push("/login");
    throw new ApiError("Session expirée, reconnectez-vous.", 401);
  }

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      payload?.message ?? "Une erreur est survenue. Réessayez.",
      response.status,
      payload?.data,
    );
  }

  return payload.data as T;
}

/** Raccourci pour les appels au backend via la passerelle /api/backend */
export function backend<T>(
  path: string,
  options?: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown },
): Promise<T> {
  return apiRequest<T>(`/api/backend${path}`, options);
}

/** Renvoie le message lisible d'une erreur inconnue */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Une erreur est survenue. Réessayez.";
}
