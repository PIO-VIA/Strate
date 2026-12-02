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
  dz = 0.3,
  tone = "hardware",
  state = "active",
  label,
  sublabel,
  dashed = false,
  shadowDropZ,
  elevateOnActive = false,
}: IsoPlatformProps) {
  const { viewport, reducedMotion } = useIsoContext();
  const uid = useId().replace(/:/g, "");
  const clipId = `iso-plat-clip-${uid}`;

  const faces = useMemo(
    () =>
      getCuboidFaces(
        { x, y, z },
        { dx, dy, dz },
        viewport,
        shadowDropZ,
        8.5
      ),
    [x, y, z, dx, dy, dz, viewport, shadowDropZ]
  );

  const colors = TONE_VARS[tone];
  const isHidden = state === "hidden";
  const contentOpacity = state === "attenuated" ? 0.45 : 1;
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

      {/* Ombre de contact au sol */}
      <path
        d={faces.roundedShadow}
        fill="var(--iso-contact-shadow)"
        opacity={contentOpacity}
      />

      {/* Masque opaque évitant les effets fantômes quand atténué */}
      <path d={faces.roundedOutline} fill="var(--bg-canvas)" />

      <g opacity={contentOpacity}>
        {/* Halo subtil lorsque la dalle est active et surélevée */}
        {state === "active" && elevateOnActive && (
          <path
            d={faces.roundedOutline}
            fill="none"
            stroke="var(--iso-glow)"
            strokeWidth={4.5}
            strokeLinejoin="round"
          />
        )}

        <g clipPath={`url(#${clipId})`}>
          <polygon
            points={faces.left}
            fill={colors.left}
            stroke={colors.left}
            strokeWidth={0.7}
            strokeLinejoin="round"
          />
          <polygon
            points={faces.right}
            fill={colors.right}
            stroke={colors.right}
            strokeWidth={0.7}
            strokeLinejoin="round"
          />
          <polygon
            points={faces.top}
            fill={colors.top}
            stroke={colors.top}
            strokeWidth={0.7}
            strokeLinejoin="round"
          />
          {!dashed && (
            <path
              d={faces.bevelTopRidge}
              fill="none"
              stroke="var(--iso-bevel)"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>

        <path
          d={faces.roundedOutline}
          fill="none"
          stroke="var(--iso-stroke)"
          strokeWidth={1.8}
          strokeLinejoin="round"
          strokeDasharray={dashed ? "6 4" : undefined}
        />

        {(label || sublabel) && (
          <g
            transform={`translate(${faces.frontBottom.x.toFixed(2)}, ${(
              faces.frontBottom.y + 16
            ).toFixed(2)})`}
          >
            {label && (
              <text
                textAnchor="middle"
                fill="var(--fg)"
                className="font-mono text-[11.5px] font-bold"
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
      </g>
    </motion.g>
  );
});
