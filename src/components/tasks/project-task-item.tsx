/**
 * Tâche détaillée dans la page d'un projet (maquette « Single projet ») :
 * titre + statut, description, échéance, personnes assignées,
 * menu « … » (Modifier / Supprimer) et commentaires repliables.
 */
import { useEffect, useRef, useState } from "react";
import { formatShortDate, getDisplayName } from "@/lib/tasks";
import type { Comment, Task, UserSummary } from "@/types/api";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badge";
import { CalendarIcon, ChevronDownIcon, DotsIcon } from "@/components/ui/icons";
import { TaskComments } from "./task-comments";
import styles from "./project-task-item.module.css";

interface ProjectTaskItemProps {
  task: Task;
  projectId: string;
  currentUser: UserSummary;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onCommentAdded: (taskId: string, comment: Comment) => void;
  /** Ouvre directement les commentaires (arrivée depuis « Voir » du tableau de bord) */
  defaultOpen?: boolean;
}

export function ProjectTaskItem({
  task,
  projectId,
  currentUser,
  onEdit,
  onDelete,
  onCommentAdded,
  defaultOpen = false,
}: ProjectTaskItemProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [areCommentsOpen, setAreCommentsOpen] = useState(defaultOpen);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const comments = task.comments ?? [];
  const panelId = `comments-${task.id}`;

  // Fermeture du menu au clic à l'extérieur ou avec Échap
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsMenuOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isMenuOpen]);

  return (
    <article
      id={`tache-${task.id}`}
      className={styles.card}
      aria-labelledby={`title-${task.id}`}
    >
      <div className={styles.top}>
        <div className={styles.info}>
          <div className={styles.titleRow}>
            <h3 id={`title-${task.id}`} className={styles.title}>
              {task.title}
            </h3>
            <StatusBadge status={task.status} />
          </div>
          {task.description && <p className={styles.description}>{task.description}</p>}

          <p className={styles.line}>
            <span className={styles.label}>Échéance :</span>
            <CalendarIcon size={16} />
            {task.dueDate ? (
              <time dateTime={task.dueDate}>{formatShortDate(task.dueDate)}</time>
            ) : (
              "Sans échéance"
            )}
          </p>

          <div className={styles.line}>
            <span className={styles.label}>Assigné à :</span>
            {task.assignees.length === 0 ? (
              <span className={styles.none}>Personne</span>
            ) : (
              <ul className={styles.assignees}>
                {task.assignees.map(({ user }) => (
                  <li key={user.id} className={styles.assignee}>
                    <Avatar user={user} labelled={false} />
                    <span className={styles.chip}>{getDisplayName(user)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className={styles.menu} ref={menuRef}>
          <button
            ref={menuButtonRef}
            type="button"
            className={styles.menuButton}
            aria-expanded={isMenuOpen}
            aria-controls={`menu-${task.id}`}
            aria-label={`Actions pour la tâche « ${task.title} »`}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <DotsIcon size={20} />
          </button>
          <ul id={`menu-${task.id}`} className={styles.menuList} hidden={!isMenuOpen}>
            <li>
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onEdit(task);
                }}
              >
                Modifier
              </button>
            </li>
            <li>
              <button
                type="button"
                className={styles.danger}
                onClick={() => {
                  setIsMenuOpen(false);
                  onDelete(task);
                }}
              >
                Supprimer
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className={styles.commentsSection}>
        <button
          type="button"
          className={styles.commentsToggle}
          aria-expanded={areCommentsOpen}
          aria-controls={panelId}
          onClick={() => setAreCommentsOpen((open) => !open)}
        >
          Commentaires ({comments.length})
          <ChevronDownIcon
            size={22}
            className={areCommentsOpen ? undefined : styles.chevronClosed}
          />
        </button>
        <div id={panelId} hidden={!areCommentsOpen}>
          {areCommentsOpen && (
            <TaskComments
              projectId={projectId}
              taskId={task.id}
              comments={comments}
              currentUser={currentUser}
              onAdded={(comment) => onCommentAdded(task.id, comment)}
            />
          )}
        </div>
      </div>
    </article>
  );
}
