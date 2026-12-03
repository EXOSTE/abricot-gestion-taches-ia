/**
 * Carte de tâche du tableau de bord (vue liste et vue Kanban).
 * Affiche le titre, la description, le projet, l'échéance, le nombre de commentaires
 * et un lien « Voir » vers la tâche dans son projet.
 */
import Link from "next/link";
import type { Task } from "@/types/api";
import { formatShortDate } from "@/lib/tasks";
import { StatusBadge } from "@/components/ui/status-badge";
import { CalendarIcon, CommentIcon, FolderIcon } from "@/components/ui/icons";
import styles from "./task-summary-card.module.css";

interface TaskSummaryCardProps {
  task: Task;
  /** "wide" = liste (bouton à droite), "compact" = colonne Kanban (bouton en bas) */
  layout?: "wide" | "compact";
}

export function TaskSummaryCard({ task, layout = "wide" }: TaskSummaryCardProps) {
  const commentsCount = task.comments?.length ?? 0;

  return (
    <article className={`${styles.card} ${styles[layout]}`}>
      <div className={styles.head}>
        <h3 className={styles.title}>{task.title}</h3>
        <StatusBadge status={task.status} />
      </div>
      {task.description && <p className={styles.description}>{task.description}</p>}

      <ul className={styles.meta}>
        <li>
          <FolderIcon size={16} />
          <span className="visually-hidden">Projet : </span>
          {task.project?.name ?? "Projet"}
        </li>
        <li>
          <CalendarIcon size={16} />
          <span className="visually-hidden">Échéance : </span>
          {task.dueDate ? (
            <time dateTime={task.dueDate}>{formatShortDate(task.dueDate)}</time>
          ) : (
            "Sans échéance"
          )}
        </li>
        <li>
          <CommentIcon size={16} />
          <span className="visually-hidden">Commentaires : </span>
          {commentsCount}
        </li>
      </ul>

      <Link
        href={`/projects/${task.projectId}#tache-${task.id}`}
        className={`btn btn--dark ${styles.link}`}
      >
        Voir<span className="visually-hidden"> la tâche « {task.title} »</span>
      </Link>
    </article>
  );
}
