"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import {
  projectIso,
  TONE_VARS,
  type ElementState,
  type IsoPoint3D,
  type IsoTone,
  type Point2D,
} from "@/lib/iso";
import { useIsoContext } from "./IsoCanvas";

export type IsoLabelProps = {
  x: number;
  y: number;
  z?: number;
  offsetX?: number;
  offsetY?: number;
  /** Position 2D résolue sans collision par SceneRenderer */
  screenPos?: Point2D;
  /** Point d'attache 2D résolu par SceneRenderer */
  screenTarget?: Point2D | null;
  text: string;
  prefix?: string;
  tone?: "default" | IsoTone;
  state?: ElementState;
  /** Point 3D exact sur la tranche ou le sommet de l'objet pointé par le ticket */
  connectorTo?: IsoPoint3D;
  /** Si true, le ticket n'apparaît qu'à l'étape où il est actif pour ne pas encombrer la suite */
  ephemeral?: boolean;
};

export function getIsoLabelDimensions(text: string, prefix?: string) {
  const fullText = prefix ? `${prefix} · ${text}` : text;
  const width = Math.max(64, Math.round(fullText.length * 7.25 + 26));
  const height = 27;
  return { fullText, width, height };
}

export const IsoLabel = React.memo(function IsoLabel({
  x,
  y,
  z = 0,
  offsetX = 0,
  offsetY = 0,
  screenPos,
  screenTarget,
  text,
  prefix,
  tone = "default",
  state = "active",
  connectorTo,
  ephemeral = false,
}: IsoLabelProps) {
  const { viewport, reducedMotion } = useIsoContext();

  const anchor = useMemo(() => {
    if (screenPos) return screenPos;
    const p = projectIso({ x, y, z }, viewport);
    return { x: p.x + offsetX, y: p.y + offsetY };
  }, [screenPos, x, y, z, offsetX, offsetY, viewport]);

  const target = useMemo(() => {
    if (screenTarget !== undefined) return screenTarget;
    return connectorTo ? projectIso(connectorTo, viewport) : null;
  }, [screenTarget, connectorTo, viewport]);

  const { fullText, width: pillWidth, height: pillHeight } = useMemo(
    () => getIsoLabelDimensions(text, prefix),
    [text, prefix]
  );

  // Calcule le départ du trait de rappel sur le bord externe de la capsule (et le masque si déjà accolé)
  const connectorSegment = useMemo(() => {
    if (!target) return null;
    const dx = target.x - anchor.x;
    const dy = target.y - anchor.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 18) return null;

    const halfW = pillWidth / 2;
    const halfH = pillHeight / 2;
    const tx = Math.abs(dx) > 1e-4 ? halfW / Math.abs(dx) : Infinity;
    const ty = Math.abs(dy) > 1e-4 ? halfH / Math.abs(dy) : Infinity;
    const tEdge = Math.min(1, tx, ty);

    const startX = anchor.x + dx * tEdge;
    const startY = anchor.y + dy * tEdge;
    if (Math.hypot(target.x - startX, target.y - startY) < 10) {
      return null;
    }
    return { startX, startY, endX: target.x, endY: target.y };
  }, [anchor, target, pillWidth, pillHeight]);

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
        ? 0.46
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
      {connectorSegment && (
        <g>
          <line
            x1={connectorSegment.startX}
            y1={connectorSegment.startY}
            x2={connectorSegment.endX}
            y2={connectorSegment.endY}
            stroke={
              effectiveState === "active"
                ? "var(--iso-link-muted)"
                : "var(--iso-grid)"
            }
            strokeWidth={1.35}
            strokeDasharray="3 3"
          />
          <circle
            cx={connectorSegment.endX}
            cy={connectorSegment.endY}
            r={2.6}
            fill={pillFill}
            stroke="var(--iso-stroke)"
            strokeWidth={1.4}
          />
        </g>
      )}

      <g transform={`translate(${anchor.x.toFixed(2)}, ${anchor.y.toFixed(2)})`}>
        {/* Ombre douce sous la capsule style « en cache · 5 min » */}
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
          strokeWidth={1.85}
        />

        <text
          y={4}
          textAnchor="middle"
          fill={pillText}
          className="font-mono text-[11.5px] font-semibold tracking-tight"
        >
          {fullText}
        </text>
      </g>
    </motion.g>
  );
});
