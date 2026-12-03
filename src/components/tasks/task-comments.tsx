/**
 * Commentaires d'une tâche : liste + formulaire d'ajout (composant « Commentaires » de la maquette).
 */
import { useId, useState, type FormEvent } from "react";
import { backend, getErrorMessage } from "@/lib/api-client";
import { formatDateTime, getDisplayName } from "@/lib/tasks";
import type { Comment, UserSummary } from "@/types/api";
import { Avatar } from "@/components/ui/avatar";
import styles from "./task-comments.module.css";

interface TaskCommentsProps {
  projectId: string;
  taskId: string;
  comments: Comment[];
  currentUser: UserSummary;
  onAdded: (comment: Comment) => void;
}

export function TaskComments({
  projectId,
  taskId,
  comments,
  currentUser,
  onAdded,
}: TaskCommentsProps) {
  const id = useId();
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Les plus anciens en premier, comme une conversation
  const ordered = [...comments].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim()) return;
    setIsSending(true);
    setError(null);
    try {
      const data = await backend<{ comment: Comment }>(
        `/projects/${projectId}/tasks/${taskId}/comments`,
        { method: "POST", body: { content: content.trim() } },
      );
      onAdded(data.comment);
      setContent("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      {ordered.length > 0 && (
        <ul className={styles.list}>
          {ordered.map((comment) => (
            <li key={comment.id} className={styles.item}>
              <Avatar user={comment.author} />
              <div className={styles.bubble}>
                <div className={styles.bubbleHead}>
                  <span className={styles.author}>{getDisplayName(comment.author)}</span>
                  <time dateTime={comment.createdAt} className={styles.date}>
                    {formatDateTime(comment.createdAt)}
                  </time>
                </div>
                <p className={styles.content}>{comment.content}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.item}>
          <Avatar user={currentUser} tone="orange" />
          <label htmlFor={`${id}-comment`} className="visually-hidden">
            Ajouter un commentaire
          </label>
          <textarea
            id={`${id}-comment`}
            className={styles.textarea}
            placeholder="Ajouter un commentaire…"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={2000}
            rows={2}
          />
        </div>
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          className={`btn btn--dark ${styles.send}`}
          disabled={!content.trim() || isSending}
        >
          {isSending ? "Envoi…" : "Envoyer"}
        </button>
      </form>
    </div>
  );
}
