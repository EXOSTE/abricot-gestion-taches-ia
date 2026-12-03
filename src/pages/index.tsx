/**
 * Racine du site : le proxy (src/proxy.ts) redirige déjà vers /dashboard ou /login.
 * Cette redirection serveur sert de filet de sécurité si le proxy ne s'exécutait pas.
 */
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: { destination: "/dashboard", permanent: false },
});

export default function HomePage() {
  return null;
}
