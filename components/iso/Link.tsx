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
  state?: ElementState;
  dashed?: boolean;
  bidirectional?: boolean;
  arrowEnd?: boolean;
  label?: string;
};

function computeArrowPolygon(
  tip: Point2D,
  prev: Point2D,
  length = 8.5,
  halfWidth = 4.2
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

export const Link = React.memo(function Link({
  from,
  to,
  via,
  state = "active",
  dashed = false,
  bidirectional = false,
  arrowEnd = true,
  label,
}: IsoLinkProps) {
  const { viewport, reducedMotion } = useIsoContext();

  const pts = useMemo(() => {
    const all3d = [from, ...(via ?? []), to];
    return all3d.map((p) => projectIso(p, viewport));
  }, [from, to, via, viewport]);

  const pathD = useMemo(
    () =>
      pts
        .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
        .join(" "),
    [pts]
  );

  const endArrow = useMemo(() => {
    if (!arrowEnd || pts.length < 2) return null;
    return computeArrowPolygon(pts[pts.length - 1], pts[pts.length - 2]);
  }, [arrowEnd, pts]);

  const startArrow = useMemo(() => {
    if (!bidirectional || pts.length < 2) return null;
    return computeArrowPolygon(pts[0], pts[1]);
  }, [bidirectional, pts]);

  const midPoint = useMemo(() => {
    const midIdx = Math.floor((pts.length - 1) / 2);
    const a = pts[midIdx];
    const b = pts[Math.min(midIdx + 1, pts.length - 1)];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }, [pts]);

  const isHidden = state === "hidden";
  const targetOpacity =
    state === "hidden" ? 0 : state === "attenuated" ? 0.32 : 1;
  const strokeColor =
    state === "active" ? "var(--iso-link)" : "var(--iso-link-muted)";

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
        strokeWidth={state === "active" ? 2 : 1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashed ? "6 4" : undefined}
      />

      {endArrow && <polygon points={endArrow} fill={strokeColor} />}
      {startArrow && <polygon points={startArrow} fill={strokeColor} />}

      {label && (
        <g
          transform={`translate(${midPoint.x.toFixed(2)}, ${(
            midPoint.y - 12
          ).toFixed(2)})`}
        >
          <rect
            x={-(label.length * 3.4 + 8)}
            y={-9}
            width={label.length * 6.8 + 16}
            height={17}
            rx={8.5}
            fill="var(--iso-pill-bg)"
            stroke="var(--iso-pill-border)"
            strokeWidth={1.1}
          />
          <text
            y={3}
            textAnchor="middle"
            fill="var(--iso-pill-fg)"
            className="font-mono text-[9.5px] font-medium"
          >
            {label}
          </text>
        </g>
      )}
    </motion.g>
  );
});

