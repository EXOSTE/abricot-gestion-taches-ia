/** Page de connexion (maquette « Log In ») */
import Link from "next/link";
import { useState } from "react";
import { AuthLayout } from "@/components/layout/auth-layout";
import { AuthForm } from "@/components/auth/auth-form";
import styles from "@/components/auth/auth-form.module.css";

export default function LoginPage() {
  const [showResetInfo, setShowResetInfo] = useState(false);

  return (
    <AuthLayout
      title="Connexion"
      imageSrc="/images/login.jpg"
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link href="/signup" className="link">
            Créer un compte
          </Link>
        </>
      }
    >
      <AuthForm mode="login" submitLabel="Se connecter">
        {/* Le backend ne propose pas de réinitialisation par email : on l'explique */}
        <button
          type="button"
          className={`link ${styles.helper}`}
          aria-expanded={showResetInfo}
          aria-controls="reset-info"
          onClick={() => setShowResetInfo((open) => !open)}
        >
          Mot de passe oublié?
        </button>
        {/* Toujours présent dans le DOM (aria-controls doit viser un id existant) */}
        <p id="reset-info" className={styles.helper} hidden={!showResetInfo}>
          Contactez l&apos;administrateur d&apos;Abricot pour réinitialiser votre mot de
          passe.
        </p>
      </AuthForm>
    </AuthLayout>
  );
}
