/**
 * Formulaire email + mot de passe, partagé par la connexion et l'inscription.
 * - Erreurs reliées aux champs par aria-describedby et annoncées (role="alert") ;
 * - bouton désactivé pendant l'envoi pour éviter les doubles soumissions.
 */
import { useRouter } from "next/router";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { apiRequest, ApiError, getErrorMessage } from "@/lib/api-client";
import styles from "./auth-form.module.css";

interface AuthFormProps {
  mode: "login" | "signup";
  submitLabel: string;
  /** Contenu affiché sous le bouton (lien « Mot de passe oublié ? ») */
  children?: ReactNode;
}

type FieldErrors = Partial<Record<"email" | "password", string>>;

/** Même règle que le backend : 8 caractères, majuscule, minuscule, chiffre, caractère spécial */
const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const PASSWORD_RULE_MESSAGE =
  "Au moins 8 caractères, dont une majuscule, une minuscule, un chiffre et un caractère spécial (@$!%*?&).";

export function AuthForm({ mode, submitLabel, children }: AuthFormProps) {
  const router = useRouter();
  const id = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Vérifications immédiates côté client (le backend revalide de toute façon) */
  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!email.trim()) errors.email = "L'email est requis.";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      errors.email = "Format d'email invalide.";
    if (!password) errors.password = "Le mot de passe est requis.";
    else if (mode === "signup" && !PASSWORD_RULE.test(password)) {
      errors.password = PASSWORD_RULE_MESSAGE;
    }
    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await apiRequest(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      await router.push("/dashboard");
    } catch (error) {
      // Erreurs de validation renvoyées par le backend, champ par champ
      const details = error instanceof ApiError ? error.details : undefined;
      const backendErrors = (details as { errors?: { field: string; message: string }[] })
        ?.errors;
      if (backendErrors?.length) {
        const mapped: FieldErrors = {};
        backendErrors.forEach(({ field, message }) => {
          if (field === "email" || field === "password") mapped[field] = message;
        });
        setFieldErrors(mapped);
      }
      setFormError(getErrorMessage(error));
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}

      <div className="field">
        <label htmlFor={`${id}-email`} className="field__label">
          Email
        </label>
        <input
          id={`${id}-email`}
          className="field__input"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? `${id}-email-error` : undefined}
          required
        />
        {fieldErrors.email && (
          <p id={`${id}-email-error`} className="field__error">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={`${id}-password`} className="field__label">
          Mot de passe
        </label>
        <input
          id={`${id}-password`}
          className="field__input"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={fieldErrors.password ? `${id}-password-error` : undefined}
          required
        />
        {fieldErrors.password && (
          <p id={`${id}-password-error`} className="field__error">
            {fieldErrors.password}
          </p>
        )}
      </div>

      <button
        type="submit"
        className={`btn btn--dark ${styles.submit}`}
        disabled={isSubmitting}
      >
        {isSubmitting ? "Patientez…" : submitLabel}
      </button>
      {children}
    </form>
  );
}
