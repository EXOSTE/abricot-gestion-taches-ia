import Image from "next/image";

interface LogoProps {
  /** Largeur affichée en pixels (la hauteur suit le ratio du logo) */
  width?: number;
  /** "orange" (en-tête, connexion) ou "black" (pied de page) */
  variant?: "orange" | "black";
  /** Le logo seul a besoin d'un texte alternatif ; dans un lien, le lien porte déjà le nom */
  alt?: string;
}

/** Ratio du logo exporté depuis Figma : 253 x 33 */
const LOGO_RATIO = 33 / 253;

/** Logo Abricot (SVG exporté de la maquette) */
export function Logo({ width = 147, variant = "orange", alt = "Abricot" }: LogoProps) {
  return (
    <Image
      src={variant === "orange" ? "/images/logo.svg" : "/images/logo-black.svg"}
      alt={alt}
      width={width}
      height={Math.round(width * LOGO_RATIO)}
      priority
    />
  );
}
