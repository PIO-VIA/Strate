"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import {
  getCuboidFaces,
  pointsToSvg,
  projectIso,
  type IsoPoint3D,
  type Point2D,
} from "@/lib/iso";
import { useIsoContext } from "./IsoCanvas";

export type PacketTone = "request" | "response" | "control" | "encap";

export type PacketProps = {
  from: IsoPoint3D;
  to: IsoPoint3D;
  via?: ReadonlyArray<IsoPoint3D>;
  /** Chemin 2D découpé aux frontières des cubes (fourni par SceneRenderer) */
  screenWaypoints?: ReadonlyArray<Point2D>;
  /** Masque toute bulle texte sur le fil pour garder le diagramme 100 % dégagé */
  showInlineLabel?: boolean;
  label?: string;
  labelOffset?: { x?: number; y?: number };
  tone?: PacketTone;
  shape?: "dot" | "cube";
  duration?: number;
  loop?: boolean;
};

const DOT_FILL: Record<PacketTone, string> = {
  request: "var(--iso-pkt-left)",
  response: "var(--iso-ok-left)",
  control: "var(--iso-net-left)",
  encap: "var(--iso-hv-left)",
};

const CUBE_FACES: Record<
  PacketTone,
  { top: string; left: string; right: string }
> = {
  request: {
    top: "var(--iso-pkt-top)",
    left: "var(--iso-pkt-left)",
    right: "var(--iso-pkt-right)",
  },
  response: {
    top: "var(--iso-ok-top)",
    left: "var(--iso-ok-left)",
    right: "var(--iso-ok-right)",
  },
  control: {
    top: "var(--iso-net-top)",
    left: "var(--iso-net-left)",
    right: "var(--iso-net-right)",
  },
  encap: {
    top: "var(--iso-hv-top)",
    left: "var(--iso-hv-left)",
    right: "var(--iso-hv-right)",
  },
};

function computeArrowPolygon(
  tip: Point2D,
  prev: Point2D,
  length = 11.5,
  halfWidth = 5.4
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

export const Packet = React.memo(function Packet({
  from,
  to,
  via,
  screenWaypoints,
  showInlineLabel = false,
  label,
  labelOffset,
  tone = "request",
  shape = "dot",
  duration = 2.1,
  loop = true,
}: PacketProps) {
  const { viewport, reducedMotion } = useIsoContext();

  const waypoints = useMemo(() => {
    if (screenWaypoints && screenWaypoints.length >= 2) {
      return screenWaypoints;
    }
    const all3d = [from, ...(via ?? []), to];
    return all3d.map((p) => projectIso(p, viewport));
  }, [screenWaypoints, from, via, to, viewport]);

  const startPt = waypoints[0];
  const endPt = waypoints[waypoints.length - 1];
  const prevEndPt = waypoints[waypoints.length - 2];

  const railPathD = useMemo(() => {
    if (waypoints.length < 2) return "";
    const pts = [...waypoints];
    pts[pts.length - 1] = pullBackEndpoint(endPt, prevEndPt, 7.5);
    return pts
      .map(
        (p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`
      )
      .join(" ");
  }, [waypoints, endPt, prevEndPt]);

  const endArrow = useMemo(() => {
    if (waypoints.length < 2) return null;
    return computeArrowPolygon(endPt, prevEndPt);
  }, [waypoints.length, endPt, prevEndPt]);

  const miniCube = useMemo(
    () =>
      getCuboidFaces(
        { x: -0.22, y: -0.22, z: -0.18 },
        { dx: 0.44, dy: 0.44, dz: 0.36 },
        { scale: viewport.scale, originX: 0, originY: 0 },
        undefined,
        4
      ),
    [viewport.scale]
  );

  const staticPos = useMemo(() => {
    const idx = Math.floor(waypoints.length * 0.55);
    return waypoints[Math.min(idx, waypoints.length - 1)];
  }, [waypoints]);

  const xKeyframes = useMemo(
    () => waypoints.map((p) => Number(p.x.toFixed(1))),
    [waypoints]
  );
  const yKeyframes = useMemo(
    () => waypoints.map((p) => Number(p.y.toFixed(1))),
    [waypoints]
  );

  const pillWidth = label ? Math.max(68, Math.round(label.length * 7.2 + 26)) : 0;
  const pillHeight = 24;
  const color = DOT_FILL[tone];
  const cubeColor = CUBE_FACES[tone];

  return (
    <g style={{ pointerEvents: "none" }}>
      {/* 1. Fil coloré lumineux complet (Départ -> Arrivée) sans aucun texte masquant */}
      <path
        d={railPathD}
        fill="none"
        stroke={color}
        strokeWidth={8}
        strokeOpacity={0.22}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <motion.path
        d={railPathD}
        fill="none"
        stroke={color}
        strokeWidth={3.1}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="7 5"
        animate={
          reducedMotion
            ? undefined
            : { strokeDashoffset: [0, -24] }
        }
        transition={
          reducedMotion
            ? undefined
            : { duration: 1.0, ease: "linear", repeat: Infinity }
        }
      />

      {/* 2. Point d'origine pulsant */}
      <g transform={`translate(${startPt.x.toFixed(2)}, ${startPt.y.toFixed(2)})`}>
        {!reducedMotion && (
          <motion.circle
            r={10}
            fill="none"
            stroke={color}
            strokeWidth={1.8}
            animate={{ r: [6.5, 13.5], opacity: [0.85, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <circle
          r={5}
          fill={color}
          stroke="var(--iso-stroke)"
          strokeWidth={1.7}
        />
      </g>

      {/* 3. Flèche + cible d'arrivée */}
      <circle
        cx={endPt.x}
        cy={endPt.y}
        r={7}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeOpacity={0.65}
      />
      {endArrow && (
        <polygon
          points={endArrow}
          fill={color}
          stroke="var(--iso-stroke)"
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
      )}

      {/* 4. Particule / Mini-cube PDU glissant sur le fil coloré */}
      <motion.g
        key={`${xKeyframes.join(",")}-${yKeyframes.join(",")}-${tone}-${label ?? ""}`}
        initial={
          reducedMotion
            ? { x: staticPos.x, y: staticPos.y, opacity: 1 }
            : { x: xKeyframes[0], y: yKeyframes[0], opacity: 0.96 }
        }
        animate={
          reducedMotion
            ? { x: staticPos.x, y: staticPos.y, opacity: 1 }
            : {
                x: xKeyframes,
                y: yKeyframes,
                opacity: 1,
              }
        }
        transition={
          reducedMotion
            ? { duration: 0 }
            : {
                duration,
                ease: "easeInOut",
                repeat: loop ? Infinity : 0,
                repeatDelay: loop ? 0.5 : 0,
              }
        }
      >
        {shape === "cube" ? (
          <g>
            <polygon points={miniCube.left} fill={cubeColor.left} />
            <polygon points={miniCube.right} fill={cubeColor.right} />
            <polygon points={miniCube.top} fill={cubeColor.top} />
            <path
              d={miniCube.roundedOutline}
              fill="none"
              stroke="var(--iso-stroke)"
              strokeWidth={1.75}
              strokeLinejoin="round"
            />
          </g>
        ) : (
          <g>
            <circle r={11.5} fill={color} opacity={0.32} />
            <circle
              r={6.6}
              fill={color}
              stroke="var(--iso-stroke)"
              strokeWidth={2}
            />
          </g>
        )}

        {showInlineLabel && label && (
          <g
            transform={`translate(${labelOffset?.x ?? 0}, ${
              labelOffset?.y ?? -25
            })`}
          >
            <rect
              x={-pillWidth / 2}
              y={-pillHeight / 2 + 2}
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
              fill="var(--iso-pill-bg)"
              stroke={color}
              strokeWidth={1.8}
            />
            <text
              y={4}
              textAnchor="middle"
              fill="var(--iso-pill-fg)"
              className="font-mono text-[10.5px] font-bold"
            >
              {label}
            </text>
          </g>
        )}
      </motion.g>
    </g>
  );
});
