/**
 * Bascule entre deux vues (Liste / Kanban, Liste / Calendrier).
 * Boutons à état (aria-pressed) : le lecteur d'écran annonce « Liste, bouton, enfoncé ».
 */
import type { ComponentType } from "react";
import styles from "./view-toggle.module.css";

export interface ViewOption<T extends string> {
  value: T;
  label: string;
  Icon: ComponentType<{ size?: number }>;
}

interface ViewToggleProps<T extends string> {
  label: string;
  options: ViewOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function ViewToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: ViewToggleProps<T>) {
  return (
    <div className={styles.group} role="group" aria-label={label}>
      {options.map(({ value: optionValue, label: optionLabel, Icon }) => (
        <button
          key={optionValue}
          type="button"
          className={`${styles.button} ${value === optionValue ? styles.active : ""}`}
          aria-pressed={value === optionValue}
          onClick={() => onChange(optionValue)}
        >
          <Icon size={18} />
          {optionLabel}
        </button>
      ))}
    </div>
  );
}
