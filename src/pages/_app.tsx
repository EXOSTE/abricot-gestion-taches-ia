import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { Inter, Manrope } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast-provider";

/*
 * Polices de la maquette : Manrope (titres) et Inter (texte).
 * next/font les télécharge au build et les sert depuis notre propre domaine :
 * aucune requête vers Google au chargement de la page.
 */
const inter = Inter({ subsets: ["latin"], display: "swap" });
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <style jsx global>{`
        :root {
          --font-inter: ${inter.style.fontFamily};
          --font-manrope: ${manrope.style.fontFamily};
        }
      `}</style>
      <ToastProvider>
        <Component {...pageProps} />
      </ToastProvider>
    </>
  );
}
