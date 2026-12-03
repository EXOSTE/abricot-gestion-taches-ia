/** Page d'inscription (maquette « Sign In ») */
import Link from "next/link";
import { AuthLayout } from "@/components/layout/auth-layout";
import { AuthForm } from "@/components/auth/auth-form";

export default function SignupPage() {
  return (
    <AuthLayout
      title="Inscription"
      imageSrc="/images/signup.jpg"
      footer={
        <>
          Déjà inscrit ?{" "}
          <Link href="/login" className="link">
            Se connecter
          </Link>
        </>
      }
    >
      <AuthForm mode="signup" submitLabel="S'inscrire" />
    </AuthLayout>
  );
}
