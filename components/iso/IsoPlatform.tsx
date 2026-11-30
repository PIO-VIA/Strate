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

export type IsoPlatformProps = {
  x: number;
  y: number;
  z?: number;
  dx: number;
  dy: number;
  dz?: number;
  tone?: IsoTone;
  state?: ElementState;
  label?: string;
  sublabel?: string;
  dashed?: boolean;
  shadowDropZ?: number;
  elevateOnActive?: boolean;
};

export const IsoPlatform = React.memo(function IsoPlatform({
  x,
  y,
  z = 0,
  dx,
  dy,
  dz = 0.28,
  tone = "hardware",
  state = "active",
  label,
  sublabel,
  dashed = false,
  shadowDropZ,
  elevateOnActive = false,
}: IsoPlatformProps) {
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
        ? 8
        : elevateOnActive && state === "active"
          ? -3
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
      {/* Ombre de contact au sol */}
      <polygon points={faces.shadow} fill="var(--iso-contact-shadow)" />

      {/* Halo subtil lorsque la dalle est active et surélevée */}
      {state === "active" && elevateOnActive && (
        <polygon
          points={faces.outline}
          fill="none"
          stroke="var(--iso-glow)"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      )}

      {/* Face gauche */}
      <polygon
        points={faces.left}
        fill={colors.left}
        stroke="var(--iso-stroke)"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeDasharray={dashed ? "5 3" : undefined}
      />

      {/* Face droite */}
      <polygon
        points={faces.right}
        fill={colors.right}
        stroke="var(--iso-stroke)"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeDasharray={dashed ? "5 3" : undefined}
      />

      {/* Face supérieure */}
      <polygon
        points={faces.top}
        fill={colors.top}
        stroke="var(--iso-stroke)"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeDasharray={dashed ? "5 3" : undefined}
      />

      {(label || sublabel) && (
        <g
          transform={`translate(${faces.frontBottom.x.toFixed(2)}, ${(
            faces.frontBottom.y + 15
          ).toFixed(2)})`}
        >
          {label && (
            <text
              textAnchor="middle"
              fill="var(--fg)"
              className="font-mono text-[11px] font-semibold"
            >
              {label}
            </text>
          )}
          {sublabel && (
            <text
              y={label ? 13 : 0}
              textAnchor="middle"
              fill="var(--fg-muted)"
              className="font-mono text-[10px]"
            >
              {sublabel}
            </text>
          )}
        </g>
      )}
    </motion.g>
  );
});

