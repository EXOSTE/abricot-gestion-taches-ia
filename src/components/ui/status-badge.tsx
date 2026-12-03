import type { TaskStatus } from "@/types/api";
import { getStatusLabel } from "@/lib/tasks";
import styles from "./status-badge.module.css";

/** Pastille colorée du statut d'une tâche (rouge = à faire, jaune = en cours, vert = terminée) */
export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`${styles.badge} ${styles[status]}`}>
      <span className="visually-hidden">Statut : </span>
      {getStatusLabel(status)}
    </span>
  );
}
