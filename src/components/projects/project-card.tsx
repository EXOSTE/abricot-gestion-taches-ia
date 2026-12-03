/**
 * Carte d'un projet (maquette « Projets ») : nom, description, progression,
 * équipe avec le propriétaire mis en avant. Toute la carte est cliquable
 * via le lien du titre (technique de la « carte bloc » : un seul lien, pas de lien imbriqué).
 */
import Link from "next/link";
import type { Project, Task } from "@/types/api";
import { getDisplayName, getProgress, getProjectPeople } from "@/lib/tasks";
import { Avatar } from "@/components/ui/avatar";
import { TeamIcon } from "@/components/ui/icons";
import styles from "./project-card.module.css";

interface ProjectCardProps {
  project: Project;
  /** Tâches du projet (pour la progression) ; null pendant le chargement */
  tasks: Task[] | null;
}

export function ProjectCard({ project, tasks }: ProjectCardProps) {
  const people = getProjectPeople(project);
  const owner = people[0];
  const others = people.slice(1);
  const progress = getProgress(tasks ?? []);

  return (
    <article className={styles.card}>
      <h2 className={styles.title}>
        <Link href={`/projects/${project.id}`} className={styles.link}>
          {project.name}
        </Link>
      </h2>
      <p className={styles.description}>{project.description}</p>

      <div className={styles.progress}>
        <div className={styles.progressLabels}>
          <span id={`progress-${project.id}`}>Progression</span>
          <span aria-hidden="true">{progress.percent}%</span>
        </div>
        <div
          className={styles.bar}
          role="progressbar"
          aria-labelledby={`progress-${project.id}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
        >
          <div className={styles.barFill} style={{ width: `${progress.percent}%` }} />
        </div>
        <p className={styles.small}>
          {tasks
            ? `${progress.done}/${progress.total} tâches terminées`
            : "Calcul en cours…"}
        </p>
      </div>

      <div className={styles.team}>
        <p className={styles.small}>
          <TeamIcon size={14} /> Équipe ({people.length})
        </p>
        <div className={styles.members}>
          <Avatar user={owner.user} tone="orange" />
          <span className={styles.ownerChip}>Propriétaire</span>
          <ul className={styles.stack} aria-label="Contributeurs">
            {others.map(({ user }) => (
              <li key={user.id}>
                <Avatar user={user} />
              </li>
            ))}
          </ul>
          <span className="visually-hidden">
            Propriétaire : {getDisplayName(owner.user)}
          </span>
        </div>
      </div>
    </article>
  );
}
