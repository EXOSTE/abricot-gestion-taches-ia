import type { ReactNode } from "react";
import styles from "./page-header.module.css";

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Boutons d'action à droite (« + Créer un projet »…) */
  actions?: ReactNode;
  /** Élément avant le titre (bouton retour) */
  before?: ReactNode;
}

/** En-tête de page : titre principal (h1), sous-titre et actions */
export function PageHeader({ title, subtitle, actions, before }: PageHeaderProps) {
  return (
    <div className={styles.header}>
      {before}
      <div className={styles.text}>
        <h1 className="heading-page">{title}</h1>
        {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
