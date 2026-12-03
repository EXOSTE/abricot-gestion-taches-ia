/**
 * Modale « Créer une tâche » / « Modifier » (maquettes correspondantes).
 * Champs : titre*, description*, échéance*, personnes assignées, statut.
 * Le bouton reste désactivé (gris) tant que les champs obligatoires sont vides.
 */
import { useId, useState, type FormEvent } from "react";
import { backend, getErrorMessage } from "@/lib/api-client";
import {
  fromDateInputValue,
  STATUS_LABELS,
  STATUS_ORDER,
  toDateInputValue,
} from "@/lib/tasks";
import type { Task, TaskInput, TaskStatus, UserSummary } from "@/types/api";
import { Modal } from "@/components/ui/modal";
import { UserMultiSelect } from "@/components/ui/user-multi-select";
import { useToast } from "@/components/ui/toast-provider";
import styles from "./task-form.module.css";

interface TaskFormModalProps {
  projectId: string;
  /** Personnes du projet pouvant être assignées */
  members: UserSummary[];
  /** Tâche à modifier ; absent = création */
  task?: Task;
  onClose: () => void;
  onSaved: () => void;
}

export function TaskFormModal({
  projectId,
  members,
  task,
  onClose,
  onSaved,
}: TaskFormModalProps) {
  const id = useId();
  const showToast = useToast();
  const isEdit = Boolean(task);

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [dueDate, setDueDate] = useState(toDateInputValue(task?.dueDate ?? null));
  const [assignees, setAssignees] = useState<UserSummary[]>(
    task?.assignees.map((a) => a.user) ?? [],
  );
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "TODO");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isValid =
    title.trim().length >= 2 && description.trim().length > 0 && dueDate !== "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) return;
    setIsSubmitting(true);
    setError(null);

    const payload: TaskInput = {
      title: title.trim(),
      description: description.trim(),
      dueDate: fromDateInputValue(dueDate),
      assigneeIds: assignees.map((user) => user.id),
      status,
    };

    try {
      if (task) {
        await backend(`/projects/${projectId}/tasks/${task.id}`, {
          method: "PUT",
          body: payload,
        });
        showToast("Tâche modifiée.");
      } else {
        const { statusApplied } = await createTask(projectId, payload);
        showToast(
          statusApplied
            ? "Tâche créée."
            : "Tâche créée, mais le statut n'a pas pu être appliqué : modifiez-la pour réessayer.",
          statusApplied ? "success" : "error",
        );
      }
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSubmitting(false);
    }
  }

  return (
    <Modal title={isEdit ? "Modifier" : "Créer une tâche"} onClose={onClose}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <p className={styles.requiredHint}>
          Les champs marqués d&apos;un astérisque (*) sont obligatoires.
        </p>

        <div className="field">
          <label htmlFor={`${id}-title`} className="field__label">
            Titre*
          </label>
          <input
            id={`${id}-title`}
            className="field__input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            required
          />
        </div>

        <div className="field">
          <label htmlFor={`${id}-description`} className="field__label">
            Description*
          </label>
          <textarea
            id={`${id}-description`}
            className="field__input"
            rows={1}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={1000}
            required
          />
        </div>

        <div className="field">
          <label htmlFor={`${id}-due`} className="field__label">
            Échéance*
          </label>
          <input
            id={`${id}-due`}
            className={`field__input ${styles.dateInput}`}
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            required
          />
        </div>

        <UserMultiSelect
          label="Assigné à :"
          selected={assignees}
          onChange={setAssignees}
          options={members}
        />

        {/* Statut : vrais boutons radio (flèches du clavier natives), stylés en badges */}
        <fieldset className={styles.statusGroup}>
          <legend>Statut :</legend>
          <div className={styles.statusOptions}>
            {STATUS_ORDER.map((value) => (
              <div key={value} className={`${styles.statusOption} ${styles[value]}`}>
                <input
                  id={`${id}-status-${value}`}
                  type="radio"
                  name={`${id}-status`}
                  value={value}
                  checked={status === value}
                  onChange={() => setStatus(value)}
                />
                <label htmlFor={`${id}-status-${value}`}>{STATUS_LABELS[value]}</label>
              </div>
            ))}
          </div>
        </fieldset>

        <div className={styles.actions}>
          <button
            type="submit"
            className="btn btn--dark"
            disabled={!isValid || isSubmitting}
          >
            {isSubmitting
              ? "Enregistrement…"
              : isEdit
                ? "Enregistrer"
                : "+ Ajouter une tâche"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/**
 * Crée une tâche. Le backend ignore le statut à la création (toujours « À faire ») :
 * si un autre statut est choisi, on le met à jour juste après.
 * Si cette mise à jour échoue, la tâche existe déjà : on ne lève pas d'erreur
 * (sinon un nouvel essai créerait un doublon), on le signale via statusApplied.
 */
export async function createTask(
  projectId: string,
  payload: TaskInput,
): Promise<{ task: Task; statusApplied: boolean }> {
  const { task } = await backend<{ task: Task }>(`/projects/${projectId}/tasks`, {
    method: "POST",
    body: payload,
  });
  if (!payload.status || payload.status === "TODO") return { task, statusApplied: true };
  try {
    await backend(`/projects/${projectId}/tasks/${task.id}`, {
      method: "PUT",
      body: { status: payload.status },
    });
    return { task, statusApplied: true };
  } catch {
    return { task, statusApplied: false };
  }
}
