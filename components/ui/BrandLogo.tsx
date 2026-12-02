import React from "react";

export type BrandLogoProps = {
  size?: number;
  className?: string;
};

/**
 * Logo isométrique du cours « Virtualisation, Réseau & Cloud Computing » :
 * dalle de socle matérielle/virtuelle bleue surmontée d'un cube Cloud vert sauge
 * et d'un nœud de flux actif.
 */
export function BrandLogo({ size = 36, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="4" y="6" width="56" height="55" rx="14" fill="var(--shadow-hard)" />
      <rect
        x="4"
        y="3.5"
        width="56"
        height="55"
        rx="14"
        fill="var(--bg-elevated)"
        stroke="var(--border-strong)"
        strokeWidth="2.6"
      />

      {/* Dalle de socle */}
      <polygon points="14,37.9 32,48.3 32,54.5 14,44.1" fill="var(--iso-vm-left)" />
      <polygon points="32,48.3 50,37.9 50,44.1 32,54.5" fill="var(--iso-vm-right)" />
      <polygon points="32,27.5 50,37.9 32,48.3 14,37.9" fill="var(--iso-vm-top)" />
      <path
        d="M 14 37.9 L 32 48.3 L 50 37.9"
        stroke="var(--iso-bevel)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        points="32,27.5 50,37.9 50,44.1 32,54.5 14,44.1 14,37.9"
        stroke="var(--iso-stroke)"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />

      {/* Cube supérieur Cloud / Actif */}
      <polygon points="19.4,16.8 32,24 32,34.5 19.4,27.3" fill="var(--iso-ok-left)" />
      <polygon points="32,24 44.6,16.8 44.6,27.3 32,34.5" fill="var(--iso-ok-right)" />
      <polygon points="32,9.5 44.6,16.8 32,24 19.4,16.8" fill="var(--iso-ok-top)" />
      <path
        d="M 19.4 16.8 L 32 24 L 44.6 16.8"
        stroke="var(--iso-bevel)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        points="32,9.5 44.6,16.8 44.6,27.3 32,34.5 19.4,27.3 19.4,16.8"
        stroke="var(--iso-stroke)"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />

      {/* Nœud de flux actif */}
      <circle
        cx="32"
        cy="16.75"
        r="3.3"
        fill="var(--iso-pkt-left)"
        stroke="var(--iso-stroke)"
        strokeWidth="1.8"
      />
    </svg>
  );
}

