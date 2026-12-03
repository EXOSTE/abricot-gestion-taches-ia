/**
 * Notifications « toast » (confirmation après une action, message d'erreur…).
 * Implémentation maison volontairement simple : une zone aria-live annonce
 * le message aux lecteurs d'écran, et le toast disparaît seul après 4 secondes.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import styles from "./toast-provider.module.css";

type ToastType = "success" | "error";

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

type ShowToast = (message: string, type?: ToastType) => void;

const ToastContext = createContext<ShowToast>(() => {});

const TOAST_DURATION_MS = 4000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  // Minuteries en cours, annulées si le composant est démonté
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const showToast = useCallback<ShowToast>((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message, type }]);
    timers.current.push(
      setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, TOAST_DURATION_MS),
    );
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {/* role="status" + aria-live="polite" : lu sans interrompre l'utilisateur */}
      <div className={styles.region} role="status" aria-live="polite">
        {toasts.map((toast) => (
          <p key={toast.id} className={`${styles.toast} ${styles[toast.type]}`}>
            {toast.message}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Hook pour afficher un toast depuis n'importe quel composant */
export function useToast(): ShowToast {
  return useContext(ToastContext);
}
