/**
 * Liste déroulante à choix multiples de collaborateurs (« Choisir un ou plusieurs collaborateurs »).
 * Accessibilité : bouton « disclosure » (aria-expanded / aria-controls) qui ouvre un groupe
 * de cases à cocher natives — utilisables au clavier (Tab, Espace) sans code supplémentaire.
 * Échap referme la liste et rend le focus au bouton.
 *
 * Deux usages :
 *  - options fixes (membres du projet, pour assigner une tâche) ;
 *  - recherche dans tous les utilisateurs via le backend (contributeurs d'un projet).
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { backend } from "@/lib/api-client";
import { getDisplayName } from "@/lib/tasks";
import type { UserSummary } from "@/types/api";
import { Avatar } from "./avatar";
import { ChevronDownIcon } from "./icons";
import styles from "./user-multi-select.module.css";

interface UserMultiSelectProps {
  label: string;
  selected: UserSummary[];
  onChange: (users: UserSummary[]) => void;
  /** Options fixes ; si absent, une recherche dans les utilisateurs est proposée */
  options?: UserSummary[];
  /** Utilisateurs à ne jamais proposer (ex. le propriétaire du projet) */
  excludeIds?: string[];
}

export function UserMultiSelect({
  label,
  selected,
  onChange,
  options,
  excludeIds = [],
}: UserMultiSelectProps) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserSummary[]>([]);
  const isSearchMode = !options;

  // Recherche d'utilisateurs (à partir de 2 caractères, comme l'exige le backend)
  useEffect(() => {
    if (!isSearchMode || query.trim().length < 2) return;
    const timer = setTimeout(() => {
      backend<{ users: UserSummary[] }>(
        `/users/search?query=${encodeURIComponent(query.trim())}`,
      )
        .then((data) => setSearchResults(data.users))
        .catch(() => setSearchResults([]));
    }, 250); // petit délai pour ne pas appeler l'API à chaque frappe
    return () => clearTimeout(timer);
  }, [query, isSearchMode]);

  // Options affichées : sélection actuelle + options fixes ou résultats de recherche (sans doublons)
  const pool = isSearchMode ? (query.trim().length >= 2 ? searchResults : []) : options;
  const visibleOptions = [...selected, ...pool]
    .filter(
      (user, index, all) => all.findIndex((other) => other.id === user.id) === index,
    )
    .filter((user) => !excludeIds.includes(user.id));

  const selectedIds = new Set(selected.map((user) => user.id));

  function toggleUser(user: UserSummary) {
    onChange(
      selectedIds.has(user.id)
        ? selected.filter((u) => u.id !== user.id)
        : [...selected, user],
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && isOpen) {
      event.stopPropagation(); // ne ferme pas la modale parente
      event.nativeEvent.stopImmediatePropagation();
      setIsOpen(false);
      buttonRef.current?.focus();
    }
  }

  const summary =
    selected.length === 0
      ? "Choisir un ou plusieurs collaborateurs"
      : selected.length === 1
        ? getDisplayName(selected[0])
        : `${selected.length} collaborateurs`;

  return (
    <div className="field" onKeyDown={handleKeyDown}>
      <span id={`${id}-label`} className="field__label">
        {label}
      </span>
      <button
        ref={buttonRef}
        type="button"
        className={`field__input ${styles.trigger}`}
        aria-expanded={isOpen}
        aria-controls={`${id}-panel`}
        aria-labelledby={`${id}-label ${id}-summary`}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span
          id={`${id}-summary`}
          className={selected.length ? styles.value : styles.placeholder}
        >
          {summary}
        </span>
        <ChevronDownIcon size={22} className={isOpen ? styles.chevronOpen : undefined} />
      </button>

      <div id={`${id}-panel`} className={styles.panel} hidden={!isOpen}>
        {isSearchMode && (
          <>
            <label htmlFor={`${id}-search`} className="visually-hidden">
              Rechercher un collaborateur par nom ou email
            </label>
            <input
              id={`${id}-search`}
              className={`field__input ${styles.search}`}
              type="search"
              placeholder="Rechercher par nom ou email (2 lettres min.)"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
            />
          </>
        )}
        <fieldset className={styles.options}>
          <legend className="visually-hidden">{label}</legend>
          {visibleOptions.length === 0 && (
            <p className={styles.empty}>
              {isSearchMode
                ? "Tapez au moins 2 lettres pour chercher."
                : "Aucun collaborateur."}
            </p>
          )}
          {visibleOptions.map((user) => (
            // Label relié explicitement à la case (for/id), comme l'exige AChecker
            <div key={user.id} className={styles.option}>
              <input
                id={`${id}-user-${user.id}`}
                type="checkbox"
                checked={selectedIds.has(user.id)}
                onChange={() => toggleUser(user)}
              />
              <label htmlFor={`${id}-user-${user.id}`}>
                <Avatar user={user} labelled={false} />
                {getDisplayName(user)} <span className={styles.email}>{user.email}</span>
              </label>
            </div>
          ))}
        </fieldset>
      </div>
    </div>
  );
}
