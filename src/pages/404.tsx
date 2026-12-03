/** Page 404 : aucune maquette fournie, on reprend le style des écrans de connexion */
import Head from "next/head";
import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import styles from "@/styles/not-found.module.css";

export default function NotFoundPage() {
  return (
    <>
      <Head>
        <title>Page introuvable | Abricot</title>
      </Head>
      <main className={styles.page}>
        <Logo width={252} />
        <p className={styles.code} aria-hidden="true">
          404
        </p>
        <h1 className={styles.title}>Page introuvable</h1>
        <p className={styles.text}>
          La page que vous cherchez n&apos;existe pas ou a été déplacée.
        </p>
        <Link href="/dashboard" className="btn btn--dark">
          Retour au tableau de bord
        </Link>
      </main>
    </>
  );
}
