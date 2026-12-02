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
  /** Si défini (ex: 1, 2, 3), affiche une pastille numérotée compacte dont le détail figure dans la légende sous le schéma */
  pinNumber?: number;
  tone?: "default" | IsoTone;
  state?: ElementState;
  connectorTo?: IsoPoint3D;
  ephemeral?: boolean;
};

export function getIsoLabelDimensions(
  text: string,
  prefix?: string,
  pinNumber?: number
) {
  if (pinNumber !== undefined) {
    return { fullText: String(pinNumber), width: 24, height: 24 };
  }
  const fullText = prefix ? `${prefix} · ${text}` : text;
  const width = Math.max(66, Math.round(fullText.length * 7.5 + 30));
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
  pinNumber,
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
    () => getIsoLabelDimensions(text, prefix, pinNumber),
    [text, prefix, pinNumber]
  );

  const isPin = pinNumber !== undefined;

  const connectorSegment = useMemo(() => {
    if (!target) return null;
    const dx = target.x - anchor.x;
    const dy = target.y - anchor.y;
    const dist = Math.hypot(dx, dy);
    if (dist < (isPin ? 14 : 18)) return null;

    const halfW = pillWidth / 2;
    const halfH = pillHeight / 2;
    const tx = Math.abs(dx) > 1e-4 ? halfW / Math.abs(dx) : Infinity;
    const ty = Math.abs(dy) > 1e-4 ? halfH / Math.abs(dy) : Infinity;
    const tEdge = Math.min(1, tx, ty);

    const startX = anchor.x + dx * tEdge;
    const startY = anchor.y + dy * tEdge;
    if (Math.hypot(target.x - startX, target.y - startY) < 6) {
      return null;
    }
    return { startX, startY, endX: target.x, endY: target.y };
  }, [anchor, target, pillWidth, pillHeight, isPin]);

  const isTinted = tone !== "default";
  const pillFill = isTinted
    ? TONE_VARS[tone].top
    : isPin
      ? "var(--iso-hw-top)"
      : "var(--iso-pill-bg)";
  const pillText =
    isTinted || isPin ? "var(--iso-on-cube)" : "var(--iso-pill-fg)";
  const pillBorder = isTinted ? "var(--iso-stroke)" : "var(--iso-pill-border)";

  const effectiveState: ElementState =
    ephemeral && state === "attenuated" ? "hidden" : state;
  const isHidden = effectiveState === "hidden";
  const targetOpacity =
    effectiveState === "hidden"
      ? 0
      : effectiveState === "attenuated"
        ? 0.48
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
                ? "var(--iso-link)"
                : "var(--iso-link-muted)"
            }
            strokeOpacity={0.7}
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />
          <circle
            cx={connectorSegment.endX}
            cy={connectorSegment.endY}
            r={2.8}
            fill={pillFill}
            stroke="var(--iso-stroke)"
            strokeWidth={1.4}
          />
        </g>
      )}

      <g transform={`translate(${anchor.x.toFixed(2)}, ${anchor.y.toFixed(2)})`}>
        {isPin ? (
          <>
            <circle
              cy={1.8}
              r={12}
              fill="var(--iso-pill-shadow)"
            />
            <circle
              r={12}
              fill={pillFill}
              stroke="var(--iso-stroke)"
              strokeWidth={1.8}
            />
            <text
              y={4}
              textAnchor="middle"
              fill={pillText}
              className="font-mono text-[11px] font-extrabold"
            >
              {fullText}
            </text>
          </>
        ) : (
          <>
            <rect
              x={-pillWidth / 2}
              y={-pillHeight / 2 + 2.2}
              width={pillWidth}
              height={pillHeight}
              rx={pillHeight / 2}
              fill="var(--iso-pill-shadow)"
            />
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
          </>
        )}
      </g>
    </motion.g>
  );
});
