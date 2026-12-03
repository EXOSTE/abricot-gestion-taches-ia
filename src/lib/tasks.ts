/**
 * Fonctions utilitaires « métier » sur les tâches, les dates et les utilisateurs.
 * Fonctions pures (sans React) : faciles à tester et à réutiliser.
 */
import type {
  Project,
  ProjectRole,
  Task,
  TaskPriority,
  TaskStatus,
  UserSummary,
} from "@/types/api";

/** Libellés français des statuts, dans l'ordre d'affichage */
export const STATUS_LABELS: Record<Exclude<TaskStatus, "CANCELLED">, string> = {
  TODO: "À faire",
  IN_PROGRESS: "En cours",
  DONE: "Terminée",
};

export const STATUS_ORDER: Exclude<TaskStatus, "CANCELLED">[] = [
  "TODO",
  "IN_PROGRESS",
  "DONE",
];

/** Poids de chaque priorité : plus c'est petit, plus c'est urgent */
const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  URGENT: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

/** Libellé affichable d'un statut (les tâches annulées n'existent pas dans la maquette) */
export function getStatusLabel(status: TaskStatus): string {
  return status === "CANCELLED" ? "Annulée" : STATUS_LABELS[status];
}

/**
 * Trie les tâches « les plus urgentes d'abord » :
 * 1) les tâches terminées en dernier, 2) par priorité, 3) par échéance la plus proche.
 */
export function sortByUrgency(tasks: Task[]): Task[] {
  const time = (task: Task) =>
    task.dueDate ? new Date(task.dueDate).getTime() : Infinity;
  return [...tasks].sort((a, b) => {
    const doneA = a.status === "DONE" ? 1 : 0;
    const doneB = b.status === "DONE" ? 1 : 0;
    if (doneA !== doneB) return doneA - doneB;
    const priority = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
    if (priority !== 0) return priority;
    return time(a) - time(b);
  });
}

/** Filtre les tâches dont le titre ou la description contient le texte recherché */
export function filterBySearch(tasks: Task[], search: string): Task[] {
  const query = normalize(search.trim());
  if (!query) return tasks;
  return tasks.filter((task) =>
    normalize(`${task.title} ${task.description ?? ""}`).includes(query),
  );
}

/** Minuscules + suppression des accents, pour une recherche tolérante */
function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Vrai si l'échéance de la tâche tombe dans le mois en cours */
export function isDueThisMonth(task: Task, now = new Date()): boolean {
  if (!task.dueDate) return false;
  const due = new Date(task.dueDate);
  return (
    due.getUTCFullYear() === now.getUTCFullYear() &&
    due.getUTCMonth() === now.getUTCMonth()
  );
}

/* ---------- Dates ---------- */

/** « 9 mars » — les échéances sont stockées à minuit UTC, on les affiche donc en UTC */
export function formatShortDate(iso: string | null): string {
  if (!iso) return "Sans échéance";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(iso));
}

/** « 23 mars, 11:20 » pour les commentaires */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" }).format(
    date,
  );
  const time = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  return `${day}, ${time}`;
}

/** Valeur attendue par <input type="date"> : « 2026-03-09 » */
export function toDateInputValue(iso: string | null): string {
  return iso ? iso.slice(0, 10) : "";
}

/** Convertit la valeur d'un <input type="date"> en date ISO (minuit UTC) pour le backend */
export function fromDateInputValue(value: string): string {
  return `${value}T00:00:00.000Z`;
}

/* ---------- Utilisateurs ---------- */

/** Nom affiché : le nom s'il existe, sinon la partie avant @ de l'email */
export function getDisplayName(user: UserSummary): string {
  return user.name?.trim() || user.email.split("@")[0];
}

/** Initiales pour les avatars : « Alice Martin » -> « AM » */
export function getInitials(user: UserSummary): string {
  const parts = getDisplayName(user).split(/\s+/).filter(Boolean);
  const initials =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2);
  return initials.toUpperCase();
}

/* ---------- Projets ---------- */

/** Tous les membres d'un projet : le propriétaire puis les contributeurs */
export function getProjectPeople(
  project: Project,
): { user: UserSummary; role: ProjectRole; isOwner: boolean }[] {
  return [
    { user: project.owner, role: "ADMIN" as ProjectRole, isOwner: true },
    ...project.members
      .filter((member) => member.userId !== project.ownerId)
      .map((member) => ({ user: member.user, role: member.role, isOwner: false })),
  ];
}

/** Statistiques d'avancement d'un projet à partir de ses tâches */
export function getProgress(tasks: Task[]): {
  done: number;
  total: number;
  percent: number;
} {
  const total = tasks.length;
  const done = tasks.filter((task) => task.status === "DONE").length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}
