"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import {
  getCuboidFaces,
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

export const Packet = React.memo(function Packet({
  from,
  to,
  via,
  screenWaypoints,
  label,
  labelOffset,
  tone = "request",
  shape = "dot",
  duration = 2.0,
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

  // Mini-cube PDU centré sur (0,0)
  const miniCube = useMemo(
    () =>
      getCuboidFaces(
        { x: -0.24, y: -0.24, z: -0.2 },
        { dx: 0.48, dy: 0.48, dz: 0.4 },
        { scale: viewport.scale, originX: 0, originY: 0 },
        undefined,
        4
      ),
    [viewport.scale]
  );

  const staticPos = useMemo(() => {
    const first = waypoints[0];
    const last = waypoints[waypoints.length - 1];
    return {
      x: first.x + (last.x - first.x) * 0.55,
      y: first.y + (last.y - first.y) * 0.55,
    };
  }, [waypoints]);

  const xKeyframes = useMemo(
    () => waypoints.map((p) => Number(p.x.toFixed(1))),
    [waypoints]
  );
  const yKeyframes = useMemo(
    () => waypoints.map((p) => Number(p.y.toFixed(1))),
    [waypoints]
  );

  const pillWidth = label
    ? Math.max(62, Math.round(label.length * 7.0 + 24))
    : 0;
  const pillHeight = 25;
  const cubeColor = CUBE_FACES[tone];

  return (
    <motion.g
      key={`${xKeyframes.join(",")}-${yKeyframes.join(",")}-${tone}-${label ?? ""}`}
      initial={
        reducedMotion
          ? { x: staticPos.x, y: staticPos.y, opacity: 1 }
          : { x: xKeyframes[0], y: yKeyframes[0], opacity: 0.94 }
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
              repeatDelay: loop ? 0.55 : 0,
            }
      }
      style={{ pointerEvents: "none" }}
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
            strokeWidth={1.7}
            strokeLinejoin="round"
          />
        </g>
      ) : (
        <g>
          <circle r={10.5} fill={DOT_FILL[tone]} opacity={0.28} />
          <circle
            r={6.2}
            fill={DOT_FILL[tone]}
            stroke="var(--iso-stroke)"
            strokeWidth={2}
          />
        </g>
      )}

      {label && (
        <g
          transform={`translate(${labelOffset?.x ?? 0}, ${
            labelOffset?.y ?? -26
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
            stroke="var(--iso-pill-border)"
            strokeWidth={1.65}
          />
          <text
            y={4}
            textAnchor="middle"
            fill="var(--iso-pill-fg)"
            className="font-mono text-[11px] font-semibold"
          >
            {label}
          </text>
        </g>
      )}
    </motion.g>
  );
});
