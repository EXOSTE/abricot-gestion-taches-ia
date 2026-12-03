/**
 * Contexte « utilisateur connecté » : le profil est chargé une fois par la mise en page
 * des pages connectées (AppLayout) puis lu partout avec useCurrentUser().
 */
import { createContext, useContext } from "react";
import type { User } from "@/types/api";

export interface CurrentUserContextValue {
  user: User;
  /** Met à jour le profil affiché (après modification dans « Mon compte ») */
  setUser: (user: User) => void;
}

export const CurrentUserContext = createContext<CurrentUserContextValue | null>(null);

export function useCurrentUser(): CurrentUserContextValue {
  const value = useContext(CurrentUserContext);
  if (!value) {
    throw new Error("useCurrentUser doit être utilisé à l'intérieur de <AppLayout>.");
  }
  return value;
}
