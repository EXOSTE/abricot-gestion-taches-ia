/**
 * Icônes SVG de la maquette, en composants React.
 * Elles sont décoratives (aria-hidden) : le texte ou l'aria-label du bouton
 * qui les contient porte le sens pour les lecteurs d'écran.
 */
import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 20, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const DashboardIcon = (p: IconProps) => (
  <Svg {...p} stroke="none" fill="currentColor">
    <rect x="3" y="3" width="8" height="10" rx="1.5" />
    <rect x="13" y="3" width="8" height="6" rx="1.5" />
    <rect x="3" y="15" width="8" height="6" rx="1.5" />
    <rect x="13" y="11" width="8" height="10" rx="1.5" />
  </Svg>
);

export const FolderIcon = (p: IconProps) => (
  <Svg {...p} stroke="none" fill="currentColor">
    <path d="M2 6.5A2.5 2.5 0 0 1 4.5 4h4.2l2 2.2h8.8A2.5 2.5 0 0 1 22 8.7v.8H6.3a2 2 0 0 0-1.9 1.4L2 18.3V6.5Z" />
    <path d="M5.4 11.3a1.5 1.5 0 0 1 1.4-1h14.6a1 1 0 0 1 .95 1.3l-2.3 7.4a2 2 0 0 1-1.9 1.4H3.2l2.2-9.1Z" />
  </Svg>
);

export const ChecklistIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" />
    <path d="m9 11 3 3 8-8" />
  </Svg>
);

export const CalendarIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M8 3v4M16 3v4M4 10h16M15 15h.01M12 15h.01" />
  </Svg>
);

export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </Svg>
);

export const CommentIcon = (p: IconProps) => (
  <Svg {...p} stroke="none" fill="currentColor">
    <path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-4.5 3.5V18H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 5v1.6h10V9H7Zm0 3.4V14h7v-1.6H7Z" />
  </Svg>
);

export const ArrowLeftIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Svg>
);

export const DotsIcon = (p: IconProps) => (
  <Svg {...p} stroke="none" fill="currentColor">
    <circle cx="6" cy="12" r="1.6" />
    <circle cx="12" cy="12" r="1.6" />
    <circle cx="18" cy="12" r="1.6" />
  </Svg>
);

export const SparkleIcon = (p: IconProps) => (
  <Svg {...p} stroke="none" fill="currentColor">
    <path d="M12 2c.5 4.8 2.7 7.6 10 10-7.3 2.4-9.5 5.2-10 10-.5-4.8-2.7-7.6-10-10 7.3-2.4 9.5-5.2 10-10Z" />
  </Svg>
);

export const ChevronDownIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);

export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);

export const TrashIcon = (p: IconProps) => (
  <Svg {...p} stroke="none" fill="currentColor">
    <path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 9Z" />
  </Svg>
);

export const PencilIcon = (p: IconProps) => (
  <Svg {...p} stroke="none" fill="currentColor">
    <path d="m14.7 5.3 4 4L8.9 19.1 4 20l.9-4.9 9.8-9.8Zm1.4-1.4 1.6-1.6a1 1 0 0 1 1.4 0l2.6 2.6a1 1 0 0 1 0 1.4l-1.6 1.6-4-4Z" />
  </Svg>
);

export const TeamIcon = (p: IconProps) => (
  <Svg {...p} stroke="none" fill="currentColor">
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2 19c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5H2Z" />
    <circle cx="17" cy="9" r="2.6" />
    <path d="M17 13.4c2.7 0 4.6 1.6 5 4.6h-4.5c-.3-1.8-1.1-3.4-2.4-4.4.6-.1 1.2-.2 1.9-.2Z" />
  </Svg>
);
