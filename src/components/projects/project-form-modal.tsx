/**
 * Modale « Créer un projet » / « Modifier un projet ».
 * - Création : nom, description, contributeurs (emails) -> POST /projects
 *   (le créateur devient automatiquement administrateur du projet).
 * - Modification (administrateurs) : PUT /projects/:id, puis ajout / retrait des contributeurs.
 * - Suppression : réservée au propriétaire (règle du backend), avec confirmation.
 */
import { useRouter } from "next/router";
import { useId, useState, type FormEvent } from "react";
import { backend, getErrorMessage } from "@/lib/api-client";
import type { Project, UserSummary } from "@/types/api";
import { Modal } from "@/components/ui/modal";
import { UserMultiSelect } from "@/components/ui/user-multi-select";
import { useToast } from "@/components/ui/toast-provider";
import styles from "@/components/tasks/task-form.module.css";

interface ProjectFormModalProps {
  /** Projet à modifier ; absent = création */
  project?: Project;
  /** Vrai si l'utilisateur connecté est le propriétaire (peut supprimer) */
  canDelete?: boolean;
  onClose: () => void;
  /** Appelé après une création ou une modification réussie */
  onSaved: (project: Project) => void;
}

export function ProjectFormModal({
  project,
  canDelete = false,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const id = useId();
  const router = useRouter();
  const showToast = useToast();
  const isEdit = Boolean(project);

  const initialContributors = project
    ? project.members.filter((m) => m.userId !== project.ownerId).map((m) => m.user)
    : [];

  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [contributors, setContributors] = useState<UserSummary[]>(initialContributors);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isValid = name.trim().length >= 2 && description.trim().length > 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) return;
    setIsSubmitting(true);
    setError(null);

    try {
      if (!project) {
        const data = await backend<{ project: Project }>("/projects", {
          method: "POST",
          body: {
            name: name.trim(),
            description: description.trim(),
            contributors: contributors.map((user) => user.email),
          },
        });
        showToast("Projet créé.");
        onSaved(data.project);
        return;
      }

      // 1) Nom et description
      await backend(`/projects/${project.id}`, {
        method: "PUT",
        body: { name: name.trim(), description: description.trim() },
      });
      // 2) Contributeurs ajoutés puis retirés
      const initialIds = new Set(initialContributors.map((u) => u.id));
      const nextIds = new Set(contributors.map((u) => u.id));
      for (const user of contributors.filter((u) => !initialIds.has(u.id))) {
        await backend(`/projects/${project.id}/contributors`, {
          method: "POST",
          body: { email: user.email, role: "CONTRIBUTOR" },
        });
      }
      for (const user of initialContributors.filter((u) => !nextIds.has(u.id))) {
        await backend(`/projects/${project.id}/contributors/${user.id}`, {
          method: "DELETE",
        });
      }
      const refreshed = await backend<{ project: Project }>(`/projects/${project.id}`);
      showToast("Projet modifié.");
      onSaved(refreshed.project);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!project) return;
    const confirmed = window.confirm(
      `Supprimer définitivement le projet « ${project.name} » et toutes ses tâches ?`,
    );
    if (!confirmed) return;
    try {
      await backend(`/projects/${project.id}`, { method: "DELETE" });
      showToast("Projet supprimé.");
      await router.push("/projects");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Modal title={isEdit ? "Modifier un projet" : "Créer un projet"} onClose={onClose}>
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
          <label htmlFor={`${id}-name`} className="field__label">
            Titre*
          </label>
          <input
            id={`${id}-name`}
            className="field__input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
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
            maxLength={500}
            required
          />
        </div>

        <UserMultiSelect
          label="Contributeurs"
          selected={contributors}
          onChange={setContributors}
          excludeIds={project ? [project.ownerId] : []}
        />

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
                : "Ajouter un projet"}
          </button>
          {isEdit && canDelete && (
            <button type="button" className="btn btn--outline" onClick={handleDelete}>
              Supprimer le projet
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
