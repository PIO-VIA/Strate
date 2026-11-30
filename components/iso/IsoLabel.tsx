"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import {
  projectIso,
  TONE_VARS,
  type ElementState,
  type IsoPoint3D,
  type IsoTone,
} from "@/lib/iso";
import { useIsoContext } from "./IsoCanvas";

export type IsoLabelProps = {
  x: number;
  y: number;
  z?: number;
  offsetX?: number;
  offsetY?: number;
  text: string;
  prefix?: string;
  tone?: "default" | IsoTone;
  state?: ElementState;
  /** Point 3D exact sur la tranche ou le sommet de l'objet pointé par le ticket */
  connectorTo?: IsoPoint3D;
  /** Si true, le ticket n'apparaît qu'à l'étape où il est actif pour ne pas encombrer la suite */
  ephemeral?: boolean;
};

export const IsoLabel = React.memo(function IsoLabel({
  x,
  y,
  z = 0,
  offsetX = 0,
  offsetY = 0,
  text,
  prefix,
  tone = "default",
  state = "active",
  connectorTo,
  ephemeral = false,
}: IsoLabelProps) {
  const { viewport, reducedMotion } = useIsoContext();

  const anchor = useMemo(() => {
    const p = projectIso({ x, y, z }, viewport);
    return { x: p.x + offsetX, y: p.y + offsetY };
  }, [x, y, z, offsetX, offsetY, viewport]);

  const target = useMemo(
    () => (connectorTo ? projectIso(connectorTo, viewport) : null),
    [connectorTo, viewport]
  );

  const fullText = prefix ? `${prefix} ${text}` : text;
  // Geist Mono à 11.5px ~ 7.1px par caractère + marges latérales
  const pillWidth = Math.max(54, Math.round(fullText.length * 7.1 + 22));
  const pillHeight = 25;

  const isTinted = tone !== "default";
  const pillFill = isTinted ? TONE_VARS[tone].top : "var(--iso-pill-bg)";
  const pillText = isTinted ? "var(--iso-on-cube)" : "var(--iso-pill-fg)";
  const pillBorder = isTinted ? "var(--iso-stroke)" : "var(--iso-pill-border)";

  const effectiveState: ElementState =
    ephemeral && state === "attenuated" ? "hidden" : state;
  const isHidden = effectiveState === "hidden";
  const targetOpacity =
    effectiveState === "hidden"
      ? 0
      : effectiveState === "attenuated"
        ? 0.45
        : 1;

  return (
    <motion.g
      initial={false}
      animate={{
        opacity: targetOpacity,
        y: reducedMotion ? 0 : isHidden ? 6 : 0,
      }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.24 }}
      style={{ pointerEvents: isHidden ? "none" : "auto" }}
      aria-hidden={isHidden}
    >
      {target && (
        <g>
          <line
            x1={anchor.x}
            y1={anchor.y}
            x2={target.x}
            y2={target.y}
            stroke={
              effectiveState === "active"
                ? "var(--iso-link)"
                : "var(--iso-link-muted)"
            }
            strokeWidth={1.35}
            strokeDasharray="3 3"
          />
          <circle
            cx={target.x}
            cy={target.y}
            r={2.8}
            fill={pillFill}
            stroke="var(--iso-stroke)"
            strokeWidth={1.4}
          />
        </g>
      )}

      <g transform={`translate(${anchor.x.toFixed(2)}, ${anchor.y.toFixed(2)})`}>
        {/* Ombre franche décalée style référence */}
        <rect
          x={-pillWidth / 2}
          y={-pillHeight / 2 + 2.2}
          width={pillWidth}
          height={pillHeight}
          rx={pillHeight / 2}
          fill="var(--iso-pill-shadow)"
        />

        {/* Capsule principale */}
        <rect
          x={-pillWidth / 2}
          y={-pillHeight / 2}
          width={pillWidth}
          height={pillHeight}
          rx={pillHeight / 2}
          fill={pillFill}
          stroke={pillBorder}
          strokeWidth={1.5}
        />

        <text
          y={4}
          textAnchor="middle"
          fill={pillText}
          className="font-mono text-[11.5px] font-semibold"
        >
          {fullText}
        </text>
      </g>
    </motion.g>
  );
});
