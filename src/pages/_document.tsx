import { Html, Head, Main, NextScript } from "next/document";

/** Document HTML commun à toutes les pages : langue française déclarée pour les lecteurs d'écran */
export default function Document() {
  return (
    <Html lang="fr">
      <Head>
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
