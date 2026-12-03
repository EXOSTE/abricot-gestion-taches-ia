/**
 * Appel du backend Abricot depuis le serveur Next (API routes).
 * Le navigateur ne parle jamais directement au backend : il passe par /api/...,
 * ce qui permet d'ajouter le JWT lu dans le cookie httpOnly.
 */
import type { ApiResponse } from "@/types/api";
import { BACKEND_URL } from "./session";

export interface BackendResult<T> {
  status: number;
  body: ApiResponse<T>;
}

/**
 * Envoie une requête au backend et renvoie le statut HTTP + le corps JSON.
 * En cas de backend injoignable, renvoie une erreur 503 lisible au lieu de planter.
 */
export async function callBackend<T>(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {},
): Promise<BackendResult<T>> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  try {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const body = (await response.json()) as ApiResponse<T>;
    return { status: response.status, body };
  } catch {
    return {
      status: 503,
      body: {
        success: false,
        message: "Le serveur est momentanément indisponible. Réessayez dans un instant.",
        error: "BACKEND_UNAVAILABLE",
      },
    };
  }
}
