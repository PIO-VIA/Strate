"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import {
  pointsToSvg,
  projectIso,
  type ElementState,
  type IsoPoint3D,
  type Point2D,
} from "@/lib/iso";
import { useIsoContext } from "./IsoCanvas";

export type IsoLinkProps = {
  from: IsoPoint3D;
  to: IsoPoint3D;
  via?: ReadonlyArray<IsoPoint3D>;
  /** Points 2D déjà découpés aux frontières des cubes (fournis par SceneRenderer) */
  screenPoints?: ReadonlyArray<Point2D>;
  /** Position 2D optimale anti-collision pour l'étiquette du lien */
  screenLabelPos?: Point2D;
  state?: ElementState;
  dashed?: boolean;
  bidirectional?: boolean;
  arrowEnd?: boolean;
  label?: string;
};

function computeArrowPolygon(
  tip: Point2D,
  prev: Point2D,
  length = 10,
  halfWidth = 4.8
): string {
  const angle = Math.atan2(tip.y - prev.y, tip.x - prev.x);
  const bx = tip.x - Math.cos(angle) * length;
  const by = tip.y - Math.sin(angle) * length;
  const perpX = -Math.sin(angle) * halfWidth;
  const perpY = Math.cos(angle) * halfWidth;

  return pointsToSvg([
    tip,
    { x: bx + perpX, y: by + perpY },
    { x: bx - perpX, y: by - perpY },
  ]);
}

function pullBackEndpoint(tip: Point2D, prev: Point2D, dist: number): Point2D {
  const dx = tip.x - prev.x;
  const dy = tip.y - prev.y;
  const len = Math.hypot(dx, dy);
  if (len <= dist + 2) return tip;
  return {
    x: tip.x - (dx / len) * dist,
    y: tip.y - (dy / len) * dist,
  };
}

export const Link = React.memo(function Link({
  from,
  to,
  via,
  screenPoints,
  screenLabelPos,
  state = "active",
  dashed = false,
  bidirectional = false,
  arrowEnd = true,
  label,
}: IsoLinkProps) {
  const { viewport, reducedMotion } = useIsoContext();

  const pts = useMemo(() => {
    if (screenPoints && screenPoints.length >= 2) {
      return screenPoints;
    }
    const all3d = [from, ...(via ?? []), to];
    return all3d.map((p) => projectIso(p, viewport));
  }, [screenPoints, from, via, to, viewport]);

  // Raccourcit légèrement le trait sous la pointe de flèche pour un sommet net
  const linePts = useMemo(() => {
    if (pts.length < 2) return pts;
    const copy = [...pts];
    if (arrowEnd) {
      copy[copy.length - 1] = pullBackEndpoint(
        copy[copy.length - 1],
        copy[copy.length - 2],
        6.5
      );
    }
    if (bidirectional) {
      copy[0] = pullBackEndpoint(copy[0], copy[1], 6.5);
    }
    return copy;
  }, [pts, arrowEnd, bidirectional]);

  const pathD = useMemo(
    () =>
      linePts
        .map(
          (p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`
        )
        .join(" "),
    [linePts]
  );

  const endArrow = useMemo(() => {
    if (!arrowEnd || pts.length < 2) return null;
    return computeArrowPolygon(pts[pts.length - 1], pts[pts.length - 2]);
  }, [arrowEnd, pts]);

  const startArrow = useMemo(() => {
    if (!bidirectional || pts.length < 2) return null;
    return computeArrowPolygon(pts[0], pts[1]);
  }, [bidirectional, pts]);

  const defaultLabelPos = useMemo(() => {
    if (screenLabelPos) return screenLabelPos;
    const midIdx = Math.floor((pts.length - 1) / 2);
    const a = pts[midIdx];
    const b = pts[Math.min(midIdx + 1, pts.length - 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    // Décalage perpendiculaire vers le haut de l'écran pour ne pas masquer le trait de flèche
    let nx = -dy / len;
    let ny = dx / len;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    return {
      x: (a.x + b.x) / 2 + nx * 15,
      y: (a.y + b.y) / 2 + ny * 15,
    };
  }, [pts, screenLabelPos]);

  const isHidden = state === "hidden";
  const targetOpacity =
    state === "hidden" ? 0 : state === "attenuated" ? 0.42 : 1;
  const strokeColor =
    state === "active" ? "var(--iso-link)" : "var(--iso-link-muted)";

  const pillW = label ? Math.max(48, Math.round(label.length * 6.7 + 16)) : 0;

  return (
    <motion.g
      initial={false}
      animate={{ opacity: targetOpacity }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.24 }}
      style={{ pointerEvents: "none" }}
      aria-hidden={isHidden}
    >
      <path
        d={pathD}
        fill="none"
        stroke={strokeColor}
        strokeWidth={state === "active" ? 2.25 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashed ? "6 5" : undefined}
      />

      {endArrow && <polygon points={endArrow} fill={strokeColor} />}
      {startArrow && <polygon points={startArrow} fill={strokeColor} />}

      {label && (
        <g
          transform={`translate(${defaultLabelPos.x.toFixed(
            2
          )}, ${defaultLabelPos.y.toFixed(2)})`}
        >
          <rect
            x={-pillW / 2}
            y={-8.5}
            width={pillW}
            height={18}
            rx={9}
            fill="var(--iso-pill-bg)"
            stroke="var(--iso-pill-border)"
            strokeWidth={1.35}
          />
          <text
            y={3.5}
            textAnchor="middle"
            fill="var(--iso-pill-fg)"
            className="font-mono text-[9.5px] font-semibold"
          >
            {label}
          </text>
        </g>
      )}
    </motion.g>
  );
});
