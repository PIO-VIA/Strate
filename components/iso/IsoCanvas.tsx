"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useReducedMotion } from "motion/react";
import {
  centerIsoBoundsAtScale,
  COS_30,
  DEFAULT_ISO_SCALE,
  fitIsoBounds,
  SIN_30,
  type IsoBounds3D,
  type IsoViewport,
  type Rect2D,
} from "@/lib/iso";

type IsoContextValue = {
  viewport: Required<IsoViewport>;
  reducedMotion: boolean;
};

const IsoContext = createContext<IsoContextValue>({
  viewport: {
    scale: DEFAULT_ISO_SCALE,
    originX: 420,
    originY: 230,
  },
  reducedMotion: false,
});

export function useIsoContext(): IsoContextValue {
  return useContext(IsoContext);
}

export type IsoLegendItem = {
  label: string;
  tone: "request" | "response" | "control" | "encap";
};

export type IsoCanvasProps = {
  width?: number;
  height?: number;
  scale?: number;
  originX?: number;
  originY?: number;
  bounds?: IsoBounds3D;
  focusBounds?: IsoBounds3D;
  cameraRect?: Rect2D;
  minViewWidth?: number;
  paddingX?: number;
  paddingY?: number;
  maxScale?: number;
  title: string;
  description?: string;
  gridStep?: number;
  legend?: ReadonlyArray<IsoLegendItem>;
  topOverlay?: React.ReactNode;
  topActions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

const LEGEND_FILL: Record<IsoLegendItem["tone"], string> = {
  request: "var(--iso-pkt-left)",
  response: "var(--iso-ok-left)",
  control: "var(--iso-net-left)",
  encap: "var(--iso-hv-left)",
};

function bounds3DToPixelRect(
  b: IsoBounds3D,
  vp: Required<IsoViewport>
): Rect2D {
  const minZ = b.minZ ?? 0;
  const maxZ = b.maxZ ?? 0;
  const uMin = (b.minX - b.maxY) * COS_30;
  const uMax = (b.maxX - b.minY) * COS_30;
  const vMin = (b.minX + b.minY) * SIN_30 - maxZ;
  const vMax = (b.maxX + b.maxY) * SIN_30 - minZ;

  return {
    minX: vp.originX + uMin * vp.scale,
    maxX: vp.originX + uMax * vp.scale,
    minY: vp.originY + vMin * vp.scale,
    maxY: vp.originY + vMax * vp.scale,
  };
}

function parseViewBox(
  attr: string | null
): [number, number, number, number] | null {
  if (!attr) return null;
  const parts = attr.trim().split(/\s+/).map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  return [parts[0], parts[1], parts[2], parts[3]];
}

export const IsoCanvas = React.memo(function IsoCanvas({
  width = 840,
  height = 460,
  scale,
  originX,
  originY,
  bounds,
  focusBounds,
  cameraRect,
  minViewWidth,
  paddingX = 42,
  paddingY = 30,
  maxScale = 46,
  title,
  description,
  gridStep = 1,
  legend,
  topOverlay,
  topActions,
  className = "",
  children,
}: IsoCanvasProps) {
  const uid = useId().replace(/:/g, "");
  const prefersReduced = useReducedMotion() ?? false;
  const svgRef = useRef<SVGSVGElement | null>(null);

  const viewport = useMemo<Required<IsoViewport>>(() => {
    if (bounds) {
      const fitted = fitIsoBounds(bounds, width, height, {
        paddingX,
        paddingY,
        maxScale,
      });
      if (scale !== undefined) {
        const centered = centerIsoBoundsAtScale(bounds, width, height, scale);
        return {
          scale,
          originX: originX ?? centered.originX,
          originY: originY ?? centered.originY,
        };
      }
      return {
        scale: fitted.scale,
        originX: originX ?? fitted.originX,
        originY: originY ?? fitted.originY,
      };
    }

    return {
      scale: scale ?? DEFAULT_ISO_SCALE,
      originX: originX ?? width / 2,
      originY: originY ?? Math.round(height * 0.54),
    };
  }, [bounds, width, height, paddingX, paddingY, maxScale, scale, originX, originY]);

  const targetViewBox = useMemo<[number, number, number, number]>(() => {
    const rect: Rect2D | null =
      cameraRect ??
      (focusBounds
        ? bounds3DToPixelRect(focusBounds, viewport)
        : bounds
          ? bounds3DToPixelRect(bounds, viewport)
          : null);

    if (!rect || width < 220) {
      return [0, 0, width, height];
    }

    const aspect = width / height;
    const rawW = Math.max(40, rect.maxX - rect.minX + 2 * paddingX);
    const rawH = Math.max(40, rect.maxY - rect.minY + 2 * paddingY);

    // Zoom caméra rapproché jusqu'à ~2.6x sur les scènes avec 1 seul serveur/cube
    const floorW = minViewWidth ?? Math.round(width * 0.38);
    const vbW = Math.max(floorW, rawW, rawH * aspect);
    const vbH = vbW / aspect;

    const cx = (rect.minX + rect.maxX) / 2;
    const cy = (rect.minY + rect.maxY) / 2;

    return [cx - vbW / 2, cy - vbH / 2, vbW, vbH];
  }, [
    cameraRect,
    focusBounds,
    bounds,
    viewport,
    width,
    height,
    paddingX,
    paddingY,
    minViewWidth,
  ]);

  const targetVbString = `${targetViewBox[0].toFixed(2)} ${targetViewBox[1].toFixed(
    2
  )} ${targetViewBox[2].toFixed(2)} ${targetViewBox[3].toFixed(2)}`;

  const [initialViewBox] = useState<string>(targetVbString);

  // Interpolation rAF fiable à 60 fps sur le viewBox SVG natif
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const current = parseViewBox(svgEl.getAttribute("viewBox"));
    if (prefersReduced || !current) {
      svgEl.setAttribute("viewBox", targetVbString);
      return;
    }

    const [sx, sy, sw, sh] = current;
    const [tx, ty, tw, th] = targetViewBox;

    if (
      Math.abs(sx - tx) < 0.5 &&
      Math.abs(sy - ty) < 0.5 &&
      Math.abs(sw - tw) < 0.5 &&
      Math.abs(sh - th) < 0.5
    ) {
      svgEl.setAttribute("viewBox", targetVbString);
      return;
    }

    const durationMs = 400;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const ease = 1 - Math.pow(1 - t, 3);
      const nx = sx + (tx - sx) * ease;
      const ny = sy + (ty - sy) * ease;
      const nw = sw + (tw - sw) * ease;
      const nh = sh + (th - sh) * ease;
      svgEl.setAttribute(
        "viewBox",
        `${nx.toFixed(2)} ${ny.toFixed(2)} ${nw.toFixed(2)} ${nh.toFixed(2)}`
      );
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [targetViewBox, targetVbString, prefersReduced]);

  const ctxValue = useMemo<IsoContextValue>(
    () => ({
      viewport,
      reducedMotion: prefersReduced,
    }),
    [viewport, prefersReduced]
  );

  const tileW = 2 * COS_30 * gridStep * viewport.scale;
  const tileH = 2 * SIN_30 * gridStep * viewport.scale;
  const patternId = `iso-grid-${uid}`;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-canvas)] ${className}`}
    >
      {(topOverlay || topActions) && (
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-2 px-3.5 pt-3.5 sm:px-4 sm:pt-4 pointer-events-none">
          <div className="pointer-events-auto flex-1 min-w-0">{topOverlay}</div>
          {topActions && (
            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              {topActions}
            </div>
          )}
        </div>
      )}

      <IsoContext.Provider value={ctxValue}>
        <svg
          ref={svgRef}
          viewBox={initialViewBox}
          role="img"
          aria-label={title}
          className="block h-auto w-full select-none"
        >
          <title>{title}</title>
          {description ? <desc>{description}</desc> : null}

          <defs>
            <pattern
              id={patternId}
              width={tileW}
              height={tileH}
              patternUnits="userSpaceOnUse"
              x={viewport.originX % tileW}
              y={viewport.originY % tileH}
            >
              <path
                d={`M 0 ${(tileH / 2).toFixed(2)} L ${(tileW / 2).toFixed(
                  2
                )} 0 L ${tileW.toFixed(2)} ${(tileH / 2).toFixed(2)} L ${(
                  tileW / 2
                ).toFixed(2)} ${tileH.toFixed(2)} Z`}
                fill="none"
                stroke="var(--iso-grid)"
                strokeWidth="1.05"
              />
            </pattern>
          </defs>

          <rect
            x={-2800}
            y={-2800}
            width={6800}
            height={6800}
            fill={`url(#${patternId})`}
          />

          {children}
        </svg>
      </IsoContext.Provider>

      {legend && legend.length > 0 && (
        <div className="pointer-events-none flex flex-wrap items-center gap-4 px-4 pb-3 pt-1 font-mono text-[11px] text-[var(--fg-muted)]">
          {legend.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--iso-stroke)]"
                style={{ backgroundColor: LEGEND_FILL[item.tone] }}
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
});
