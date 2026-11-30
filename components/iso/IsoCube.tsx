"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import {
  getCuboidFaces,
  TONE_VARS,
  type ElementState,
  type IsoTone,
} from "@/lib/iso";
import { useIsoContext } from "./IsoCanvas";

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
  elevateOnActive?: boolean;
  shadowDropZ?: number;
};

export const IsoCube = React.memo(function IsoCube({
  x,
  y,
  z = 0,
  dx = 1.6,
  dy = 1.6,
  dz = 1.3,
  tone = "vm",
  state = "active",
  label,
  sublabel,
  badge,
  elevateOnActive = true,
  shadowDropZ,
}: IsoCubeProps) {
  const { viewport, reducedMotion } = useIsoContext();

  const faces = useMemo(
    () => getCuboidFaces({ x, y, z }, { dx, dy, dz }, viewport, shadowDropZ),
    [x, y, z, dx, dy, dz, viewport, shadowDropZ]
  );

  const colors = TONE_VARS[tone];
  const isHidden = state === "hidden";
  const targetOpacity =
    state === "hidden" ? 0 : state === "attenuated" ? 0.36 : 1;
  const targetY =
    reducedMotion
      ? 0
      : state === "hidden"
        ? 10
        : elevateOnActive && state === "active"
          ? -4
          : 0;

  return (
    <motion.g
      initial={false}
      animate={{ opacity: targetOpacity, y: targetY }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
      }
      style={{ pointerEvents: isHidden ? "none" : "auto" }}
      aria-hidden={isHidden}
    >
      {/* Ombre portée */}
      <polygon points={faces.shadow} fill="var(--iso-contact-shadow)" />

      {/* Halo discret d'élément actif */}
      {state === "active" && (
        <polygon
          points={faces.outline}
          fill="none"
          stroke="var(--iso-glow)"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
      )}

      {/* Face gauche (luminosité intermédiaire) */}
      <polygon
        points={faces.left}
        fill={colors.left}
        stroke="var(--iso-stroke)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />

      {/* Face droite (luminosité sombre) */}
      <polygon
        points={faces.right}
        fill={colors.right}
        stroke="var(--iso-stroke)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />

      {/* Face dessus (luminosité claire) */}
      <polygon
        points={faces.top}
        fill={colors.top}
        stroke="var(--iso-stroke)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />

      {/* Libellé centré sur le volume */}
      {(label || sublabel) && (
        <g
          transform={`translate(${faces.centerTop.x.toFixed(2)}, ${(
            faces.centerTop.y + (sublabel ? -2 : 3)
          ).toFixed(2)})`}
        >
          {label && (
            <text
              textAnchor="middle"
              fill="var(--iso-on-cube)"
              className="font-mono text-[11.5px] font-bold tracking-tight"
            >
              {label}
            </text>
          )}
          {sublabel && (
            <text
              y={12}
              textAnchor="middle"
              fill="var(--iso-on-cube)"
              opacity={0.82}
              className="font-mono text-[9.5px] font-medium"
            >
              {sublabel}
            </text>
          )}
        </g>
      )}

      {/* Mini badge technique optionnel au-dessus du sommet */}
      {badge && (
        <g
          transform={`translate(${faces.centerTop.x.toFixed(2)}, ${(
            faces.centerTop.y - 20
          ).toFixed(2)})`}
        >
          <rect
            x={-(badge.length * 3.5 + 8)}
            y={-9}
            width={badge.length * 7 + 16}
            height={17}
            rx={5}
            fill="var(--iso-pill-bg)"
            stroke="var(--iso-pill-border)"
            strokeWidth={1.2}
          />
          <text
            y={3}
            textAnchor="middle"
            fill="var(--iso-pill-fg)"
            className="font-mono text-[9.5px] font-semibold"
          >
            {badge}
          </text>
        </g>
      )}
    </motion.g>
  );
});

