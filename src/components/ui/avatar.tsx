import type { UserSummary } from "@/types/api";
import { getDisplayName, getInitials } from "@/lib/tasks";
import styles from "./avatar.module.css";

interface AvatarProps {
  user: UserSummary;
  size?: "sm" | "md" | "lg";
  /** Orange clair pour l'utilisateur connecté / le propriétaire, gris sinon */
  tone?: "orange" | "grey" | "strong";
  /** Si false, l'avatar est décoratif (le nom est déjà écrit à côté) */
  labelled?: boolean;
}

/** Pastille ronde avec les initiales de l'utilisateur */
export function Avatar({
  user,
  size = "sm",
  tone = "grey",
  labelled = true,
}: AvatarProps) {
  return (
    <span
      className={`${styles.avatar} ${styles[size]} ${styles[tone]}`}
      {...(labelled
        ? { role: "img", "aria-label": getDisplayName(user), title: getDisplayName(user) }
        : { "aria-hidden": true })}
    >
      {getInitials(user)}
    </span>
  );
}
