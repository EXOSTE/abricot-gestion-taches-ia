/**
 * Tableau de bord personnel (maquettes « Dashboard » et « Dashboard vue Kanban »).
 * - Vue liste : tâches assignées à l'utilisateur, les plus urgentes d'abord, avec recherche ;
 * - Vue Kanban : tâches du mois en cours, rangées par statut.
 */
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { PageHeader } from "@/components/ui/page-header";
import { ViewToggle, type ViewOption } from "@/components/ui/view-toggle";
import { CalendarIcon, ChecklistIcon, SearchIcon } from "@/components/ui/icons";
import { TaskSummaryCard } from "@/components/tasks/task-summary-card";
import { ProjectFormModal } from "@/components/projects/project-form-modal";
import { useCurrentUser } from "@/hooks/use-current-user";
import { backend, getErrorMessage } from "@/lib/api-client";
import {
  filterBySearch,
  getDisplayName,
  isDueThisMonth,
  sortByUrgency,
  STATUS_ORDER,
} from "@/lib/tasks";
import type { Task } from "@/types/api";
import styles from "@/styles/dashboard.module.css";

type DashboardView = "list" | "kanban";

const VIEW_OPTIONS: ViewOption<DashboardView>[] = [
  { value: "list", label: "Liste", Icon: ChecklistIcon },
  { value: "kanban", label: "Kanban", Icon: CalendarIcon },
];

/** Titres des colonnes Kanban (au pluriel, comme dans la maquette) */
const KANBAN_TITLES = {
  TODO: "À faire",
  IN_PROGRESS: "En cours",
  DONE: "Terminées",
} as const;

function DashboardContent() {
  const router = useRouter();
  const { user } = useCurrentUser();
  const [view, setView] = useState<DashboardView>("list");
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [isCreatingProject, setIsCreatingProject] = useState(false);

  useEffect(() => {
    backend<{ tasks: Task[] }>("/dashboard/assigned-tasks")
      .then((data) => setTasks(data.tasks))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  // Vue liste : recherche + tri par urgence (recalculés seulement si les données changent)
  const listTasks = useMemo(
    () => sortByUrgency(filterBySearch(tasks ?? [], search)),
    [tasks, search],
  );
  const monthTasks = useMemo(
    () => sortByUrgency((tasks ?? []).filter((task) => isDueThisMonth(task))),
    [tasks],
  );

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        subtitle={
          <p>Bonjour {getDisplayName(user)}, voici un aperçu de vos projets et tâches</p>
        }
        actions={
          <button
            type="button"
            className="btn btn--dark"
            onClick={() => setIsCreatingProject(true)}
          >
            + Créer un projet
          </button>
        }
      />

      <ViewToggle
        label="Affichage des tâches"
        options={VIEW_OPTIONS}
        value={view}
        onChange={setView}
      />

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!tasks && !error && <p role="status">Chargement des tâches…</p>}

      {tasks && view === "list" && (
        <section className={`panel ${styles.listPanel}`} aria-labelledby="assigned-title">
          <div className={styles.listHeader}>
            <div>
              <h2 id="assigned-title" className={styles.sectionTitle}>
                Mes tâches assignées
              </h2>
              <p className={styles.sectionSubtitle}>Par ordre de priorité</p>
            </div>
            <div className={styles.search}>
              <label htmlFor="dashboard-search" className="visually-hidden">
                Rechercher une tâche
              </label>
              <input
                id="dashboard-search"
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
            {listTasks.length} tâche{listTasks.length > 1 ? "s" : ""} affichée
            {listTasks.length > 1 ? "s" : ""}
          </p>
          {listTasks.length === 0 ? (
            <p className={styles.empty}>
              {search
                ? "Aucune tâche ne correspond à votre recherche."
                : "Aucune tâche ne vous est assignée."}
            </p>
          ) : (
            <ul className={styles.taskList}>
              {listTasks.map((task) => (
                <li key={task.id}>
                  <TaskSummaryCard task={task} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tasks && view === "kanban" && (
        <section aria-labelledby="kanban-title">
          <h2 id="kanban-title" className="visually-hidden">
            Mes tâches du mois par statut
          </h2>
          <div className={styles.kanban}>
            {STATUS_ORDER.map((status) => {
              const columnTasks = monthTasks.filter((task) => task.status === status);
              return (
                <section
                  key={status}
                  className={styles.column}
                  aria-labelledby={`col-${status}`}
                >
                  <h3 id={`col-${status}`} className={styles.columnTitle}>
                    {KANBAN_TITLES[status]}
                    <span className={styles.count}>
                      <span className="visually-hidden">, nombre de tâches : </span>
                      {columnTasks.length}
                    </span>
                  </h3>
                  {columnTasks.length === 0 ? (
                    <p className={styles.empty}>Aucune tâche ce mois-ci.</p>
                  ) : (
                    <ul className={styles.columnList}>
                      {columnTasks.map((task) => (
                        <li key={task.id}>
                          <TaskSummaryCard task={task} layout="compact" />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </section>
      )}

      {isCreatingProject && (
        <ProjectFormModal
          onClose={() => setIsCreatingProject(false)}
          onSaved={(project) => router.push(`/projects/${project.id}`)}
        />
      )}
    </>
  );
}

export default function DashboardPage() {
  return (
    <AppLayout title="Tableau de bord">
      <DashboardContent />
    </AppLayout>
  );
}
