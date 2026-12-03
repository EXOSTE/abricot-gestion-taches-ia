/**
 * Modale de génération de tâches par IA (maquettes « Modale création de tâche IA »
 * et « Modale liste de tâche IA »).
 *
 * Parcours :
 * 1. l'utilisateur décrit ce qu'il veut dans le champ du bas ;
 * 2. /api/ai/generate-tasks (côté serveur) lance la RAG et renvoie des propositions ;
 * 3. l'utilisateur peut modifier, supprimer, ou relancer un prompt pour en ajouter d'autres ;
 * 4. « Ajouter les tâches » les enregistre dans le projet courant.
 */
import { useId, useRef, useState, type FormEvent } from "react";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import type { GeneratedTask } from "@/types/api";
import { Modal } from "@/components/ui/modal";
import { PencilIcon, SparkleIcon, TrashIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast-provider";
import { createTask } from "./task-form-modal";
import styles from "./ai-task-modal.module.css";

interface AiTaskModalProps {
  projectId: string;
  onClose: () => void;
  onSaved: () => void;
}

/** Tâche proposée avec un identifiant local (pour les clés React et l'édition) */
interface DraftTask extends GeneratedTask {
  key: string;
}

export function AiTaskModal({ projectId, onClose, onSaved }: AiTaskModalProps) {
  const id = useId();
  const showToast = useToast();
  const [prompt, setPrompt] = useState("");
  const [drafts, setDrafts] = useState<DraftTask[]>([]);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Compteur pour donner une clé unique à chaque proposition (fonctionne aussi hors HTTPS)
  const nextKey = useRef(0);

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (prompt.trim().length < 3 || isGenerating) return;
    setIsGenerating(true);
    setError(null);
    try {
      const data = await apiRequest<{ tasks: GeneratedTask[] }>(
        "/api/ai/generate-tasks",
        {
          method: "POST",
          body: { projectId, prompt: prompt.trim() },
        },
      );
      // Les nouvelles propositions s'ajoutent à la liste existante
      setDrafts((current) => [
        ...current,
        ...data.tasks.map((task) => ({ ...task, key: `draft-${nextKey.current++}` })),
      ]);
      setPrompt("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsGenerating(false);
    }
  }

  function updateDraft(key: string, changes: Partial<GeneratedTask>) {
    setDrafts((current) =>
      current.map((d) => (d.key === key ? { ...d, ...changes } : d)),
    );
  }

  function removeDraft(key: string) {
    setDrafts((current) => current.filter((d) => d.key !== key));
  }

  /** Enregistre toutes les tâches validées dans le projet (une requête par tâche) */
  async function handleSaveAll() {
    const valid = drafts.filter((d) => d.title.trim().length >= 2);
    if (valid.length === 0) return;
    setIsSaving(true);
    setError(null);
    try {
      for (const draft of valid) {
        await createTask(projectId, {
          title: draft.title.trim(),
          description: draft.description.trim() || undefined,
        });
      }
      showToast(
        `${valid.length} tâche${valid.length > 1 ? "s ajoutées" : " ajoutée"} au projet.`,
      );
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  }

  const promptForm = (
    <form className={styles.promptForm} onSubmit={handleGenerate}>
      <label htmlFor={`${id}-prompt`} className="visually-hidden">
        Décrivez les tâches que vous souhaitez ajouter
      </label>
      <input
        id={`${id}-prompt`}
        className={styles.promptInput}
        placeholder="Décrivez les tâches que vous souhaitez ajouter..."
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        maxLength={1000}
        disabled={isGenerating}
        autoComplete="off"
      />
      <button
        type="submit"
        className={styles.promptSubmit}
        disabled={prompt.trim().length < 3 || isGenerating}
        aria-label="Générer les tâches avec l'IA"
      >
        <SparkleIcon size={12} />
      </button>
    </form>
  );

  return (
    <Modal
      title={
        <>
          <SparkleIcon size={22} className={styles.titleIcon} />
          {drafts.length > 0 ? "Vos tâches..." : "Créer une tâche"}
        </>
      }
      onClose={onClose}
      footer={promptForm}
    >
      {/* Zone annoncée aux lecteurs d'écran : chargement, erreurs, résultats */}
      <div aria-live="polite" className={styles.live}>
        {isGenerating && (
          <p className={styles.loading}>
            <span className={styles.spinner} aria-hidden="true" />
            L&apos;IA analyse votre demande et les tâches existantes du projet…
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      {drafts.length === 0 && !isGenerating && (
        <p className={styles.hint}>
          Exemple : « Mettre en place le paiement par carte avec gestion des
          remboursements ». L&apos;IA s&apos;appuie sur les tâches déjà présentes dans le
          projet pour proposer des tâches cohérentes.
        </p>
      )}

      {drafts.length > 0 && (
        <>
          <ul className={styles.list}>
            {drafts.map((draft, index) => (
              <li key={draft.key} className={styles.card}>
                {editingKey === draft.key ? (
                  <div className={styles.editFields}>
                    <div className="field">
                      <label htmlFor={`${draft.key}-title`} className="field__label">
                        Titre de la tâche {index + 1}
                      </label>
                      <input
                        id={`${draft.key}-title`}
                        className="field__input"
                        value={draft.title}
                        onChange={(event) =>
                          updateDraft(draft.key, { title: event.target.value })
                        }
                        maxLength={100}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`${draft.key}-desc`} className="field__label">
                        Description
                      </label>
                      <textarea
                        id={`${draft.key}-desc`}
                        className="field__input"
                        rows={2}
                        value={draft.description}
                        onChange={(event) =>
                          updateDraft(draft.key, { description: event.target.value })
                        }
                        maxLength={500}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className={styles.cardTitle}>{draft.title}</h3>
                    {draft.description && (
                      <p className={styles.cardDescription}>{draft.description}</p>
                    )}
                  </>
                )}

                <div className={styles.cardActions}>
                  <button type="button" onClick={() => removeDraft(draft.key)}>
                    <TrashIcon size={16} /> Supprimer
                    <span className="visually-hidden"> la tâche « {draft.title} »</span>
                  </button>
                  <span aria-hidden="true" className={styles.separator} />
                  <button
                    type="button"
                    aria-pressed={editingKey === draft.key}
                    onClick={() =>
                      setEditingKey(editingKey === draft.key ? null : draft.key)
                    }
                  >
                    <PencilIcon size={16} />{" "}
                    {editingKey === draft.key ? "Terminer" : "Modifier"}
                    <span className="visually-hidden"> la tâche « {draft.title} »</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className={`btn btn--dark ${styles.addAll}`}
            onClick={handleSaveAll}
            disabled={isSaving || isGenerating}
          >
            {isSaving ? "Ajout en cours…" : "+ Ajouter les tâches"}
          </button>
        </>
      )}
    </Modal>
  );
}
