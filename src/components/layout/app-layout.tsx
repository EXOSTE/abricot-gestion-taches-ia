/**
 * Mise en page des pages connectées : lien d'évitement, en-tête de navigation,
 * contenu principal et pied de page. Charge aussi le profil de l'utilisateur connecté.
 */
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState, type ReactNode } from "react";
import { backend, getErrorMessage } from "@/lib/api-client";
import { CurrentUserContext } from "@/hooks/use-current-user";
import type { User } from "@/types/api";
import { Avatar } from "@/components/ui/avatar";
import { DashboardIcon, FolderIcon } from "@/components/ui/icons";
import { Logo } from "@/components/ui/logo";
import styles from "./app-layout.module.css";

interface AppLayoutProps {
  /** Titre de l'onglet du navigateur (critère WCAG 2.4.2) */
  title: string;
  children: ReactNode;
}

const NAV_LINKS = [
  { href: "/dashboard", label: "Tableau de bord", Icon: DashboardIcon },
  { href: "/projects", label: "Projets", Icon: FolderIcon },
];

export function AppLayout({ title, children }: AppLayoutProps) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Chargement du profil de l'utilisateur connecté
  useEffect(() => {
    backend<{ user: User }>("/auth/profile")
      .then((data) => setUser(data.user))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const isAccountPage = router.pathname === "/account";

  return (
    <>
      <Head>
        <title>{`${title} | Abricot`}</title>
      </Head>
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/dashboard" className={styles.logoLink}>
            {/* Le texte alternatif de l'image donne le nom du lien (exigé par AChecker) */}
            <Logo alt="Abricot, tableau de bord" />
          </Link>

          <nav aria-label="Navigation principale" className={styles.nav}>
            <ul className={styles.navList}>
              {NAV_LINKS.map(({ href, label, Icon }) => {
                const isActive = router.pathname.startsWith(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <Icon size={26} />
                      <span className={styles.navLabel}>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <Link
            href="/account"
            className={styles.accountLink}
            aria-current={isAccountPage ? "page" : undefined}
          >
            <span className="visually-hidden">Mon compte</span>
            {user && (
              <Avatar
                user={user}
                size="lg"
                tone={isAccountPage ? "strong" : "orange"}
                labelled={false}
              />
            )}
          </Link>
        </div>
      </header>

      <main id="contenu" className={styles.main} tabIndex={-1}>
        {error && <p className="form-error">{error}</p>}
        {user && (
          <CurrentUserContext.Provider value={{ user, setUser }}>
            {children}
          </CurrentUserContext.Provider>
        )}
        {!user && !error && (
          <p className={styles.loading} role="status">
            Chargement…
          </p>
        )}
      </main>

      <footer className={styles.footer}>
        <Logo variant="black" width={101} alt="Abricot" />
        <p>Abricot 2025</p>
      </footer>
    </>
  );
}
