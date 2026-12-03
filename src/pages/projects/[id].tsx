/**
 * Page d'un projet (maquette « Single projet ») :
 * en-tête (retour, nom, « Modifier » pour les admins), boutons « Créer une tâche » et « IA »,
 * contributeurs, puis liste des tâches (vue Liste ou Calendrier, filtre par statut, recherche).
 *
 * Droits (spécifications) :
 * - administrateur : modifier le projet + gérer les tâches ;
 * - contributeur : créer / modifier / supprimer des tâches ;
 * - non membre : le backend répond 403, on affiche un message d'accès refusé.
 */
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Avatar } from "@/components/ui/avatar";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ChecklistIcon,
  SearchIcon,
  SparkleIcon,
} from "@/components/ui/icons";
import { ViewToggle, type ViewOption } from "@/components/ui/view-toggle";
import { useToast } from "@/components/ui/toast-provider";
import { ProjectFormModal } from "@/components/projects/project-form-modal";
import { ProjectTaskItem } from "@/components/tasks/project-task-item";
import { TaskFormModal } from "@/components/tasks/task-form-modal";
import { AiTaskModal } from "@/components/tasks/ai-task-modal";
import { useCurrentUser } from "@/hooks/use-current-user";
import { ApiError, backend, getErrorMessage } from "@/lib/api-client";
import {
  filterBySearch,
  formatShortDate,
  getDisplayName,
  getProjectPeople,
  sortByUrgency,
  STATUS_LABELS,
  STATUS_ORDER,
} from "@/lib/tasks";
import type { Comment, Project, Task, TaskStatus } from "@/types/api";
import styles from "@/styles/project.module.css";

type TasksView = "list" | "calendar";
type ModalState =
  | { type: "edit-project" }
  | { type: "create-task" }
  | { type: "edit-task"; task: Task }
  | { type: "ai" }
  | null;

const VIEW_OPTIONS: ViewOption<TasksView>[] = [
  { value: "list", label: "Liste", Icon: ChecklistIcon },
  { value: "calendar", label: "Calendrier", Icon: CalendarIcon },
];

function ProjectContent({ projectId }: { projectId: string }) {
  const showToast = useToast();
  const { user } = useCurrentUser();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [error, setError] = useState<{ message: string; status: number } | null>(null);
  const [view, setView] = useState<TasksView>("list");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  // Incrémenté pour recharger les données après une création / modification
  const [reloadKey, setReloadKey] = useState(0);
  // Tâche ciblée par l'ancre #tache-… (lien « Voir » du tableau de bord).
  // Ce composant n'est rendu que côté navigateur (après chargement du profil) : window existe.
  const [targetTaskId] = useState(
    () => window.location.hash.replace("#tache-", "") || null,
  );

  // Chargement du projet et de ses tâches (en parallèle)
  useEffect(() => {
    Promise.all([
      backend<{ project: Project }>(`/projects/${projectId}`),
      backend<{ tasks: Task[] }>(`/projects/${projectId}/tasks`),
    ])
      .then(([projectData, tasksData]) => {
        setProject(projectData.project);
        setTasks(tasksData.tasks);
      })
      .catch((err) =>
        setError({
          message: getErrorMessage(err),
          status: err instanceof ApiError ? err.status : 0,
        }),
      );
  }, [projectId, reloadKey]);

  // Une fois les tâches affichées, on fait défiler jusqu'à la tâche visée par l'ancre
  useEffect(() => {
    if (tasks && targetTaskId) {
      document
        .getElementById(`tache-${targetTaskId}`)
        ?.scrollIntoView({ block: "start" });
    }
  }, [tasks, targetTaskId]);

  const visibleTasks = useMemo(() => {
    const filtered = (tasks ?? []).filter(
      (task) => statusFilter === "ALL" || task.status === statusFilter,
    );
    return sortByUrgency(filterBySearch(filtered, search));
  }, [tasks, statusFilter, search]);

  // Vue calendrier : tâches regroupées par jour d'échéance, dans l'ordre chronologique
  const tasksByDay = useMemo(() => {
    const groups = new Map<string, Task[]>();
    [...visibleTasks]
      .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"))
      .forEach((task) => {
        const key = task.dueDate ? task.dueDate.slice(0, 10) : "none";
        groups.set(key, [...(groups.get(key) ?? []), task]);
      });
    return [...groups.entries()];
  }, [visibleTasks]);

  if (error) {
    return (
      <div className={styles.errorBox}>
        <h1 className="heading-page">
          {error.status === 403 ? "Accès refusé" : "Projet indisponible"}
        </h1>
        <p>
          {error.status === 403
            ? "Vous n'êtes ni administrateur ni contributeur de ce projet."
            : error.message}
        </p>
        <Link href="/projects" className="btn btn--dark">
          Retour à mes projets
        </Link>
      </div>
    );
  }

  if (!project || !tasks) return <p role="status">Chargement du projet…</p>;

  const isAdmin = project.userRole === "ADMIN";
  const isOwner = project.ownerId === user.id;
  const people = getProjectPeople(project);
  const members = people.map((person) => person.user);

  async function handleDeleteTask(task: Task) {
    if (!window.confirm(`Supprimer la tâche « ${task.title} » ?`)) return;
    try {
      await backend(`/projects/${projectId}/tasks/${task.id}`, { method: "DELETE" });
      setTasks((current) => current?.filter((t) => t.id !== task.id) ?? null);
      showToast("Tâche supprimée.");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  }

  function handleCommentAdded(taskId: string, comment: Comment) {
    setTasks(
      (current) =>
        current?.map((t) =>
          t.id === taskId ? { ...t, comments: [...(t.comments ?? []), comment] } : t,
        ) ?? null,
    );
  }

  function closeModalAndReload() {
    setModal(null);
    setReloadKey((key) => key + 1);
  }

  const renderTask = (task: Task) => (
    <li key={task.id}>
      <ProjectTaskItem
        task={task}
        projectId={projectId}
        currentUser={user}
        onEdit={(t) => setModal({ type: "edit-task", task: t })}
        onDelete={handleDeleteTask}
        onCommentAdded={handleCommentAdded}
        defaultOpen={task.id === targetTaskId}
      />
    </li>
  );

  return (
    <>
      {/* Le titre de l'onglet reprend le nom du projet (remplace celui d'AppLayout) */}
      <Head>
        <title>{`${project.name} | Abricot`}</title>
      </Head>
      <div className={styles.header}>
        <Link href="/projects" className={styles.back} aria-label="Retour à mes projets">
          <ArrowLeftIcon size={20} />
        </Link>
        <div className={styles.headerText}>
          <div className={styles.titleRow}>
            <h1 className="heading-page">{project.name}</h1>
            {isAdmin && (
              <button
                type="button"
                className="link"
                onClick={() => setModal({ type: "edit-project" })}
              >
                Modifier<span className="visually-hidden"> le projet</span>
              </button>
            )}
          </div>
          {project.description && (
            <p className={styles.description}>{project.description}</p>
          )}
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className="btn btn--dark btn--small"
            onClick={() => setModal({ type: "create-task" })}
          >
            Créer une tâche
          </button>
          <button
            type="button"
            className="btn btn--orange btn--small"
            onClick={() => setModal({ type: "ai" })}
            aria-label="Générer des tâches avec l'IA"
          >
            <SparkleIcon size={18} /> IA
          </button>
        </div>
      </div>

      <section className={styles.contributors} aria-labelledby="contributors-title">
        <h2 id="contributors-title" className={styles.contributorsTitle}>
          Contributeurs{" "}
          <span className={styles.muted}>
            {people.length} personne{people.length > 1 ? "s" : ""}
          </span>
        </h2>
        <ul className={styles.people}>
          {people.map(({ user: person, isOwner: owner }) => (
            <li key={person.id} className={styles.person}>
              <Avatar user={person} tone={owner ? "orange" : "grey"} labelled={false} />
              <span className={owner ? styles.ownerChip : styles.chip}>
                {owner ? (
                  <>
                    Propriétaire
                    <span className="visually-hidden"> : {getDisplayName(person)}</span>
                  </>
                ) : (
                  getDisplayName(person)
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={`panel ${styles.tasksPanel}`} aria-labelledby="tasks-title">
        <div className={styles.tasksHeader}>
          <div className={styles.tasksTitle}>
            <h2 id="tasks-title" className={styles.sectionTitle}>
              Tâches
            </h2>
            <p className={styles.muted}>Par ordre de priorité</p>
          </div>
          <ViewToggle
            label="Affichage des tâches"
            options={VIEW_OPTIONS}
            value={view}
            onChange={setView}
          />
          <div className={styles.filter}>
            <label htmlFor="status-filter" className="visually-hidden">
              Filtrer par statut
            </label>
            <select
              id="status-filter"
              className="field__input"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as TaskStatus | "ALL")
              }
            >
              <option value="ALL">Statut</option>
              {STATUS_ORDER.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.search}>
            <label htmlFor="project-search" className="visually-hidden">
              Rechercher une tâche
            </label>
            <input
              id="project-search"
              className="field__input"
              type="search"
              placeholder="Rechercher une tâche"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <SearchIcon size={18} className={styles.searchIcon} />
          </div>
        </div>

        <p className="visually-hidden" role="status">
          {visibleTasks.length} tâche{visibleTasks.length > 1 ? "s" : ""} affichée
          {visibleTasks.length > 1 ? "s" : ""}
        </p>

        {visibleTasks.length === 0 ? (
          <p className={styles.empty}>
            {tasks.length === 0
              ? "Aucune tâche pour le moment. Créez-en une ou laissez l'IA vous aider !"
              : "Aucune tâche ne correspond à ces critères."}
          </p>
        ) : view === "list" ? (
          <ul className={styles.taskList}>{visibleTasks.map(renderTask)}</ul>
        ) : (
          <div className={styles.calendar}>
            {tasksByDay.map(([day, dayTasks]) => (
              <section key={day} aria-labelledby={`day-${day}`}>
                <h3 id={`day-${day}`} className={styles.dayTitle}>
                  <CalendarIcon size={18} />
                  {day === "none"
                    ? "Sans échéance"
                    : formatShortDate(`${day}T00:00:00.000Z`)}
                </h3>
                <ul className={styles.taskList}>{dayTasks.map(renderTask)}</ul>
              </section>
            ))}
          </div>
        )}
      </section>

      {modal?.type === "edit-project" && (
        <ProjectFormModal
          project={project}
          canDelete={isOwner}
          onClose={() => setModal(null)}
          onSaved={(updated) => {
            setProject({ ...updated, userRole: project.userRole });
            setModal(null);
          }}
        />
      )}
      {(modal?.type === "create-task" || modal?.type === "edit-task") && (
        <TaskFormModal
          projectId={projectId}
          members={members}
          task={modal.type === "edit-task" ? modal.task : undefined}
          onClose={() => setModal(null)}
          onSaved={closeModalAndReload}
        />
      )}
      {modal?.type === "ai" && (
        <AiTaskModal
          projectId={projectId}
          onClose={() => setModal(null)}
          onSaved={closeModalAndReload}
        />
      )}
    </>
  );
}

export default function ProjectPage() {
  const router = useRouter();
  const projectId = typeof router.query.id === "string" ? router.query.id : null;

  return (
    <AppLayout title="Projet">
      {projectId ? (
        <ProjectContent key={projectId} projectId={projectId} />
      ) : (
        <p role="status">Chargement…</p>
      )}
    </AppLayout>
  );
}
