/**
 * Fenêtre modale accessible (motif « dialog » des WAI-ARIA Authoring Practices) :
 * - role="dialog" + aria-modal + titre relié par aria-labelledby ;
 * - le focus entre dans la modale à l'ouverture et revient sur le bouton d'origine à la fermeture ;
 * - Tab / Maj+Tab bouclent à l'intérieur (piège de focus) ;
 * - Échap ou clic sur le fond ferment la modale ;
 * - le défilement de la page est bloqué pendant l'ouverture.
 */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "./icons";
import styles from "./modal.module.css";

interface ModalProps {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Pied de modale fixe (ex. champ de prompt de l'IA) */
  footer?: ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Éléments réellement atteignables avec Tab : on exclut ceux d'un panneau masqué
 * ([hidden]) et, dans un groupe de boutons radio, ceux qui ne sont pas cochés
 * (le navigateur ne s'arrête que sur le radio coché).
 */
function getTabbableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => {
      if (element.closest("[hidden]")) return false;
      if (
        element instanceof HTMLInputElement &&
        element.type === "radio" &&
        !element.checked
      ) {
        const group = container.querySelectorAll<HTMLInputElement>(
          `input[type="radio"][name="${CSS.escape(element.name)}"]`,
        );
        return !Array.from(group).some((radio) => radio.checked);
      }
      return true;
    },
  );
}

export function Modal({ title, onClose, children, footer }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // On garde onClose dans une ref pour ne pas relancer l'effet à chaque rendu du parent
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    // Focus sur le premier champ (ou à défaut sur la modale elle-même)
    const firstField = dialog.querySelector<HTMLElement>("input, textarea, select");
    (firstField ?? dialog).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const focusables = getTabbableElements(dialog);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      // Bouclage : Tab sur le dernier -> premier ; Maj+Tab sur le premier -> dernier
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    // Filet de sécurité : si le focus sort malgré tout de la modale, on le ramène dedans
    const handleFocusIn = (event: FocusEvent) => {
      if (!dialog.contains(event.target as Node)) {
        (getTabbableElements(dialog)[0] ?? dialog).focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  return createPortal(
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        // Clic sur le fond (et non dans la modale) = fermeture
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fermer"
        >
          <CloseIcon size={22} />
        </button>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
