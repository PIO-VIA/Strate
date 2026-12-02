"use client";

import React, { useId, useMemo } from "react";
import { motion } from "motion/react";
import {
  getCuboidFaces,
  TONE_VARS,
  type ElementState,
  type IsoTone,
} from "@/lib/iso";
import { useIsoContext } from "./IsoCanvas";

export type CubeIconKind =
  | "globe"
  | "server"
  | "switch"
  | "router"
  | "container"
  | "cpu"
  | "database"
  | "shield"
  | "layers"
  | "none";

export type IsoCubeProps = {
  x: number;
  y: number;
  z?: number;
  dx?: number;
  dy?: number;
  dz?: number;
  tone?: IsoTone;
  state?: ElementState;
  label?: string;
  sublabel?: string;
  badge?: string;
  icon?: CubeIconKind;
  elevateOnActive?: boolean;
  shadowDropZ?: number;
};

function inferCubeIcon(
  tone: IsoTone,
  label?: string,
  sublabel?: string
): Exclude<CubeIconKind, "none"> {
  const hay = `${label ?? ""} ${sublabel ?? ""}`.toLowerCase();

  if (
    hay.includes("dns") ||
    hay.includes("navigateur") ||
    hay.includes("internet") ||
    hay.includes("igw") ||
    hay.includes("http") ||
    hay.includes("public") ||
    hay.includes("client")
  ) {
    return "globe";
  }
  if (
    hay.includes("tls") ||
    hay.includes("sg") ||
    hay.includes("pare-feu") ||
    hay.includes("firewall") ||
    hay.includes("ipsec") ||
    hay.includes("vpn") ||
    hay.includes("iommu") ||
    hay.includes("sec")
  ) {
    return "shield";
  }
  if (
    hay.includes("db") ||
    hay.includes("postgres") ||
    hay.includes("sql") ||
    hay.includes("stockage") ||
    hay.includes("data") ||
    hay.includes("cache") ||
    hay.includes("table") ||
    hay.includes("ipam") ||
    hay.includes("inactif") ||
    hay.includes("ram")
  ) {
    return "database";
  }
  if (
    hay.includes("switch") ||
    hay.includes("br0") ||
    hay.includes("docker0") ||
    hay.includes("bridge") ||
    hay.includes("tor") ||
    hay.includes("ovs")
  ) {
    return "switch";
  }
  if (
    hay.includes("routeur") ||
    hay.includes("router") ||
    hay.includes("nat") ||
    hay.includes("vtep") ||
    hay.includes("spine") ||
    hay.includes("leaf") ||
    hay.includes("nlb") ||
    hay.includes("alb") ||
    hay.includes("lb") ||
    hay.includes("service") ||
    hay.includes("vip")
  ) {
    return "router";
  }
  if (
    hay.includes("cpu") ||
    hay.includes("vt-x") ||
    hay.includes("vmcs") ||
    hay.includes("ring") ||
    hay.includes("ept") ||
    hay.includes("mmu") ||
    hay.includes("phy") ||
    hay.includes("scheduler")
  ) {
    return "cpu";
  }
  if (
    hay.includes("pod") ||
    hay.includes("conteneur") ||
    hay.includes("docker") ||
    hay.includes("cni") ||
    hay.includes("veth") ||
    tone === "container"
  ) {
    return "container";
  }
  if (
    hay.includes("hyperviseur") ||
    hay.includes("kvm") ||
    hay.includes("esxi") ||
    hay.includes("xen") ||
    hay.includes("vmm") ||
    tone === "hypervisor"
  ) {
    return "layers";
  }
  if (tone === "network") {
    return "router";
  }
  return "server";
}

function CubePictogram({
  kind,
  cx,
  cy,
  scale = 1,
}: {
  kind: Exclude<CubeIconKind, "none">;
  cx: number;
  cy: number;
  scale?: number;
}) {
  return (
    <g
      transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${scale.toFixed(
        2
      )}) translate(-11, -11)`}
      fill="none"
      stroke="var(--iso-on-cube)"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === "globe" && (
        <>
          <circle cx="11" cy="11" r="8.5" />
          <ellipse cx="11" cy="11" rx="4" ry="8.5" />
          <line x1="2.8" y1="11" x2="19.2" y2="11" />
        </>
      )}

      {kind === "server" && (
        <>
          <rect x="3" y="4" width="16" height="6" rx="1.8" />
          <rect x="3" y="12" width="16" height="6" rx="1.8" />
          <circle cx="6.5" cy="7" r="0.9" fill="var(--iso-on-cube)" />
          <line x1="10" y1="7" x2="15.5" y2="7" />
          <circle cx="6.5" cy="15" r="0.9" fill="var(--iso-on-cube)" />
          <line x1="10" y1="15" x2="15.5" y2="15" />
        </>
      )}

      {kind === "switch" && (
        <>
          <path d="M4 8h13l-2.8-2.8" />
          <path d="M18 14H5l2.8 2.8" />
        </>
      )}

      {kind === "router" && (
        <>
          <circle cx="11" cy="11" r="8.2" />
          <path d="M11 6v10M6 11h10" />
          <path d="M9 8l2-2 2 2M9 14l2 2 2-2" />
        </>
      )}

      {kind === "container" && (
        <>
          <rect x="3.5" y="5" width="15" height="12" rx="2" />
          <line x1="8.5" y1="5.5" x2="8.5" y2="16.5" />
          <line x1="13.5" y1="5.5" x2="13.5" y2="16.5" />
        </>
      )}

      {kind === "cpu" && (
        <>
          <rect x="6" y="6" width="10" height="10" rx="1.8" />
          <path d="M9 3v3M13 3v3M9 16v3M13 16v3M3 9h3M3 13h3M16 9h3M16 13h3" />
        </>
      )}

      {kind === "database" && (
        <>
          <ellipse cx="11" cy="6.5" rx="7" ry="2.8" />
          <path d="M4 6.5v9c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-9" />
          <path d="M4 11c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8" />
        </>
      )}

      {kind === "shield" && (
        <>
          <path d="M11 3.5l6.8 2.6v4.8c0 4.2-2.9 7.1-6.8 8.6-3.9-1.5-6.8-4.4-6.8-8.6V6.1L11 3.5z" />
          <path d="M8.5 11.3l1.8 1.8 3.4-3.6" />
        </>
      )}

      {kind === "layers" && (
        <>
          <polygon points="11,4 18.5,8 11,12 3.5,8" />
          <path d="M3.5 12l7.5 4 7.5-4" />
          <path d="M3.5 15.5l7.5 4 7.5-4" />
        </>
      )}
    </g>
  );
}

export const IsoCube = React.memo(function IsoCube({
  x,
  y,
  z = 0,
  dx = 1.7,
  dy = 1.7,
  dz = 1.38,
  tone = "vm",
  state = "active",
  label,
  sublabel,
  badge,
  icon,
  elevateOnActive = true,
  shadowDropZ,
}: IsoCubeProps) {
  const { viewport, reducedMotion } = useIsoContext();
  const uid = useId().replace(/:/g, "");
  const clipId = `iso-cube-clip-${uid}`;

  const isFullCube = dz >= 0.85 && dx >= 1.0 && dy >= 1.0;
  const cornerRadius = isFullCube ? 12 : 6.5;

  const faces = useMemo(
    () =>
      getCuboidFaces(
        { x, y, z },
        { dx, dy, dz },
        viewport,
        shadowDropZ,
        cornerRadius
      ),
    [x, y, z, dx, dy, dz, viewport, shadowDropZ, cornerRadius]
  );

  const colors = TONE_VARS[tone];
  const isHidden = state === "hidden";
  const contentOpacity = state === "attenuated" ? 0.45 : 1;
  const targetY =
    reducedMotion
      ? 0
      : state === "hidden"
        ? 10
        : elevateOnActive && state === "active"
          ? -4
          : 0;

  const cubePixelWidth = faces.bbox.maxX - faces.bbox.minX;
  const resolvedIcon =
    icon === "none"
      ? null
      : isFullCube && (label || icon)
        ? icon ?? inferCubeIcon(tone, label, sublabel)
        : null;

  // Tout le contenu (icône + titre + sous-titre) reste centré dans le losange supérieur,
  // comme « DNS résolveur » et « Serveur web » sur la référence, sans déborder sur les voisins.
  const iconScale = cubePixelWidth < 92 ? 0.72 : cubePixelWidth < 115 ? 0.84 : 0.96;
  const iconY = faces.centerTop.y - (label ? (cubePixelWidth < 95 ? 11 : 14) : 0);
  const titleY = faces.centerTop.y + (resolvedIcon ? (cubePixelWidth < 95 ? 6 : 8) : 2);
  const sublabelY = titleY + (cubePixelWidth < 95 ? 11 : 13);

  const titleFontSize =
    cubePixelWidth < 90
      ? 9.5
      : label && label.length > 12
        ? 10.2
        : cubePixelWidth < 110
          ? 10.8
          : 12.2;
  const subFontSize = cubePixelWidth < 95 ? 8.2 : 9.4;

  // Les pastilles numérotées + la légende sous le schéma remplacent les badges flottants au-dessus des cubes
  const showBadge = false && Boolean(badge) && cubePixelWidth >= 96;

  return (
    <motion.g
      initial={false}
      animate={{ opacity: isHidden ? 0 : 1, y: targetY }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
      }
      style={{ pointerEvents: isHidden ? "none" : "auto" }}
      aria-hidden={isHidden}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={faces.roundedOutline} />
        </clipPath>
      </defs>

      {/* Ombre portée arrondie */}
      <path
        d={faces.roundedShadow}
        fill="var(--iso-contact-shadow)"
        opacity={contentOpacity}
      />

      {/* Masque opaque empêchant les arêtes arrière de transparaître à travers un cube atténué */}
      <path d={faces.roundedOutline} fill="var(--bg-canvas)" />

      <g opacity={contentOpacity}>
        {/* Halo subtil lorsque l'élément est actif */}
        {state === "active" && (
          <path
            d={faces.roundedOutline}
            fill="none"
            stroke="var(--iso-glow)"
            strokeWidth={5.5}
            strokeLinejoin="round"
          />
        )}

        {/* 3 faces ombrées découpées dans la silhouette arrondie + biseau lumineux interne */}
        <g clipPath={`url(#${clipId})`}>
          <polygon
            points={faces.left}
            fill={colors.left}
            stroke={colors.left}
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
          <polygon
            points={faces.right}
            fill={colors.right}
            stroke={colors.right}
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
          <polygon
            points={faces.top}
            fill={colors.top}
            stroke={colors.top}
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
          <path
            d={faces.bevelTopRidge}
            fill="none"
            stroke="var(--iso-bevel)"
            strokeWidth={isFullCube ? 2.4 : 1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Contour extérieur unique épais et arrondi */}
        <path
          d={faces.roundedOutline}
          fill="none"
          stroke="var(--iso-stroke)"
          strokeWidth={isFullCube ? 2.2 : 1.7}
          strokeLinejoin="round"
        />

        {/* Icône vectorielle sur la partie haute du losange supérieur */}
        {resolvedIcon && (
          <CubePictogram
            kind={resolvedIcon}
            cx={faces.centerTop.x}
            cy={iconY}
            scale={iconScale}
          />
        )}

        {/* Titre et sous-titre centrés proprement dans le losange supérieur */}
        {(label || sublabel) && (
          <g>
            {label && (
              <text
                x={faces.centerTop.x}
                y={titleY}
                textAnchor="middle"
                fill="var(--iso-on-cube)"
                style={{ fontSize: `${titleFontSize}px` }}
                className="font-sans font-extrabold tracking-tight"
              >
                {label}
              </text>
            )}
            {sublabel && (
              <text
                x={faces.centerTop.x}
                y={sublabelY}
                textAnchor="middle"
                fill="var(--iso-on-cube)"
                opacity={0.84}
                style={{ fontSize: `${subFontSize}px` }}
                className="font-mono font-semibold"
              >
                {sublabel}
              </text>
            )}
          </g>
        )}

        {/* Mini badge optionnel au-dessus du sommet arrière */}
        {showBadge && badge && (
          <g
            transform={`translate(${faces.centerTop.x.toFixed(2)}, ${(
              faces.bbox.minY - 11
            ).toFixed(2)})`}
          >
            <rect
              x={-(badge.length * 3.2 + 7)}
              y={-8}
              width={badge.length * 6.4 + 14}
              height={15}
              rx={7.5}
              fill="var(--iso-pill-bg)"
              stroke="var(--iso-pill-border)"
              strokeWidth={1.3}
            />
            <text
              y={2.8}
              textAnchor="middle"
              fill="var(--iso-pill-fg)"
              className="font-mono text-[9px] font-bold"
            >
              {badge}
            </text>
          </g>
        )}
      </g>
    </motion.g>
  );
});
