/**
 * Types des données renvoyées par l'API backend Abricot.
 * Ils reprennent exactement la forme du JSON envoyé par le backend (Express + Prisma).
 */

/** Enveloppe commune à toutes les réponses du backend */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

/** Utilisateur tel qu'il apparaît dans les relations (auteur, assigné, membre…) */
export interface UserSummary {
  id: string;
  email: string;
  name: string | null;
}

/** Profil complet de l'utilisateur connecté */
export interface User extends UserSummary {
  createdAt: string;
  updatedAt?: string;
}

/** Rôle de l'utilisateur dans un projet (le propriétaire est considéré ADMIN) */
export type ProjectRole = "ADMIN" | "CONTRIBUTOR";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "CANCELLED";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface ProjectMember {
  id: string;
  role: ProjectRole;
  joinedAt: string;
  userId: string;
  user: UserSummary;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  owner: UserSummary;
  members: ProjectMember[];
  _count?: { tasks: number };
  /** Rôle de l'utilisateur connecté dans ce projet */
  userRole?: ProjectRole | null;
  /** Présent dans la route /dashboard/projects-with-tasks */
  tasks?: Task[];
}

export interface Comment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: UserSummary;
}

export interface TaskAssignee {
  id: string;
  assignedAt: string;
  user: UserSummary;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  projectId: string;
  creatorId: string;
  creator?: UserSummary;
  project?: { id: string; name: string };
  assignees: TaskAssignee[];
  comments?: Comment[];
}

/** Données envoyées pour créer ou modifier une tâche */
export interface TaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  assigneeIds?: string[];
}

/** Tâche proposée par l'IA, avant d'être enregistrée dans le projet */
export interface GeneratedTask {
  title: string;
  description: string;
}
