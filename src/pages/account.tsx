/**
 * Page « Mon compte » : modification du nom, du prénom, de l'email et du mot de passe.
 * Le backend stocke un seul champ « name » : on le découpe en Prénom / Nom pour l'affichage
 * et on le recompose à l'enregistrement.
 * Changer de mot de passe exige le mot de passe actuel (règle du backend) : ce champ
 * n'apparaît que lorsqu'un nouveau mot de passe est saisi.
 */
import { useRouter } from "next/router";
import { useId, useState, type FormEvent } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { useToast } from "@/components/ui/toast-provider";
import { useCurrentUser } from "@/hooks/use-current-user";
import { apiRequest, backend, getErrorMessage } from "@/lib/api-client";
import { getDisplayName } from "@/lib/tasks";
import type { User } from "@/types/api";
import styles from "@/styles/account.module.css";

/** « Alice Martin » -> { firstName: "Alice", lastName: "Martin" } */
function splitName(name: string | null): { firstName: string; lastName: string } {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  return { firstName: parts[0] ?? "", lastName: parts.slice(1).join(" ") };
}

function AccountContent() {
  const id = useId();
  const router = useRouter();
  const showToast = useToast();
  const { user, setUser } = useCurrentUser();
  const initial = splitName(user.name);

  const [lastName, setLastName] = useState(initial.lastName);
  const [firstName, setFirstName] = useState(initial.firstName);
  const [email, setEmail] = useState(user.email);
  const [newPassword, setNewPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (newPassword && !currentPassword) {
      setError("Saisissez votre mot de passe actuel pour en définir un nouveau.");
      return;
    }
    setIsSubmitting(true);
    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
      const data = await backend<{ user: User }>("/auth/profile", {
        method: "PUT",
        body: { name: fullName, email: email.trim() },
      });
      // Le profil est enregistré : on met l'affichage à jour avant le mot de passe,
      // pour rester juste même si le changement de mot de passe échoue ensuite.
      setUser({ ...user, ...data.user });
      if (newPassword) {
        await backend("/auth/password", {
          method: "PUT",
          body: { currentPassword, newPassword },
        });
        setNewPassword("");
        setCurrentPassword("");
      }
      showToast("Informations mises à jour.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogout() {
    await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    await router.push("/login");
  }

  return (
    <section className={`panel ${styles.panel}`} aria-labelledby="account-title">
      <h1 id="account-title" className={styles.title}>
        Mon compte
      </h1>
      <p className={styles.subtitle}>{getDisplayName(user)}</p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="field">
          <label htmlFor={`${id}-last`} className="field__label">
            Nom
          </label>
          <input
            id={`${id}-last`}
            className="field__input"
            autoComplete="family-name"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={`${id}-first`} className="field__label">
            Prénom
          </label>
          <input
            id={`${id}-first`}
            className="field__input"
            autoComplete="given-name"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
        </div>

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
          />
        </div>

        <div className="field">
          <label htmlFor={`${id}-password`} className="field__label">
            Mot de passe
          </label>
          <input
            id={`${id}-password`}
            className="field__input"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••••••"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            aria-describedby={`${id}-password-hint`}
          />
          <p id={`${id}-password-hint`} className={styles.hint}>
            Laissez vide pour conserver le mot de passe actuel.
          </p>
        </div>

        {newPassword && (
          <div className="field">
            <label htmlFor={`${id}-current`} className="field__label">
              Mot de passe actuel
            </label>
            <input
              id={`${id}-current`}
              className="field__input"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </div>
        )}

        <div className={styles.actions}>
          <button type="submit" className="btn btn--dark" disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement…" : "Modifier les informations"}
          </button>
          <button type="button" className="btn btn--outline" onClick={handleLogout}>
            Se déconnecter
          </button>
        </div>
      </form>
    </section>
  );
}

export default function AccountPage() {
  return (
    <AppLayout title="Mon compte">
      <AccountContent />
    </AppLayout>
  );
}
