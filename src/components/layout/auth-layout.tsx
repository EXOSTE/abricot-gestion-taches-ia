/**
 * Mise en page des écrans Connexion / Inscription :
 * formulaire à gauche, photo décorative à droite (masquée sur mobile).
 */
import Head from "next/head";
import Image from "next/image";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import styles from "./auth-layout.module.css";

interface AuthLayoutProps {
  title: string;
  /** Photo de droite (différente entre connexion et inscription dans la maquette) */
  imageSrc: string;
  children: ReactNode;
  /** Lien de bas de page : « Pas encore de compte ? Créer un compte » */
  footer: ReactNode;
}

export function AuthLayout({ title, imageSrc, children, footer }: AuthLayoutProps) {
  return (
    <>
      <Head>
        <title>{`${title} | Abricot`}</title>
      </Head>
      <div className={styles.page}>
        <main className={styles.formSide}>
          <Logo width={252} />
          <div className={styles.formWrapper}>
            <h1 className={styles.title}>{title}</h1>
            {children}
          </div>
          <p className={styles.footer}>{footer}</p>
        </main>
        <div className={styles.imageSide}>
          {/* Image purement décorative : alt vide pour que les lecteurs d'écran l'ignorent */}
          <Image
            src={imageSrc}
            alt=""
            fill
            sizes="(max-width: 900px) 0px, 61vw"
            priority
          />
        </div>
      </div>
    </>
  );
}
