/**
 * Liste des projets de l'utilisateur (maquette « Projets ») :
 * projets dont il est propriétaire ou contributeur.
 */
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectFormModal } from "@/components/projects/project-form-modal";
import { backend, getErrorMessage } from "@/lib/api-client";
import type { Project, Task } from "@/types/api";
import styles from "@/styles/projects.module.css";

function ProjectsContent() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [tasksByProject, setTasksByProject] = useState<Record<string, Task[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    backend<{ projects: Project[] }>("/projects")
      .then(async (data) => {
        setProjects(data.projects);
        // Tâches de chaque projet, chargées en parallèle, pour calculer la progression
        const entries = await Promise.all(
          data.projects.map(async (project) => {
            const result = await backend<{ tasks: Task[] }>(
              `/projects/${project.id}/tasks`,
            );
            return [project.id, result.tasks] as const;
          }),
        );
        setTasksByProject(Object.fromEntries(entries));
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  return (
    <>
      <PageHeader
        title="Mes projets"
        subtitle={<p>Gérez vos projets</p>}
        actions={
          <button
            type="button"
            className="btn btn--dark"
            onClick={() => setIsCreating(true)}
          >
            + Créer un projet
          </button>
        }
      />

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!projects && !error && <p role="status">Chargement des projets…</p>}
      {projects?.length === 0 && (
        <p className={styles.empty}>
          Vous ne participez encore à aucun projet. Créez le premier !
        </p>
      )}

      {projects && projects.length > 0 && (
        <ul className={styles.grid}>
          {projects.map((project) => (
            <li key={project.id}>
              <ProjectCard project={project} tasks={tasksByProject[project.id] ?? null} />
            </li>
          ))}
        </ul>
      )}

      {isCreating && (
        <ProjectFormModal
          onClose={() => setIsCreating(false)}
          onSaved={(project) => router.push(`/projects/${project.id}`)}
        />
      )}
    </>
  );
}

export default function ProjectsPage() {
  return (
    <AppLayout title="Mes projets">
      <ProjectsContent />
    </AppLayout>
  );
}
