"use client";

import React, { createContext, useContext, useId, useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  centerIsoBoundsAtScale,
  COS_30,
  DEFAULT_ISO_SCALE,
  fitIsoBounds,
  SIN_30,
  type IsoBounds3D,
  type IsoViewport,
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
  /** Boîte englobante 3D globale de la scène (calcule automatiquement l'échelle et le centrage) */
  bounds?: IsoBounds3D;
  /** Sous-boîte 3D active à centrer dynamiquement au milieu du canevas à échelle constante */
  focusBounds?: IsoBounds3D;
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

export const IsoCanvas = React.memo(function IsoCanvas({
  width = 840,
  height = 420,
  scale,
  originX,
  originY,
  bounds,
  focusBounds,
  paddingX = 64,
  paddingY = 38,
  maxScale = 42,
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
      originY: originY ?? Math.round(height * 0.55),
    };
  }, [bounds, width, height, paddingX, paddingY, maxScale, scale, originX, originY]);

  // Translation douce pour garder les éléments visibles centrés à chaque étape sans changer l'échelle
  const cameraShift = useMemo(() => {
    if (!focusBounds) {
      return { x: 0, y: 0 };
    }
    const targetOrigin = centerIsoBoundsAtScale(
      focusBounds,
      width,
      height,
      viewport.scale
    );
    return {
      x: targetOrigin.originX - viewport.originX,
      y: targetOrigin.originY - viewport.originY,
    };
  }, [focusBounds, width, height, viewport]);

  const ctxValue = useMemo<IsoContextValue>(
    () => ({
      viewport,
      reducedMotion: prefersReduced,
    }),
    [viewport, prefersReduced]
  );

  // Dimensions exactes d'une maille losange à ±30°
  const tileW = 2 * COS_30 * gridStep * viewport.scale;
  const tileH = 2 * SIN_30 * gridStep * viewport.scale;
  const patternId = `iso-grid-${uid}`;
  const maskId = `iso-fade-${uid}`;
  const gradId = `iso-rad-${uid}`;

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
          viewBox={`0 0 ${width} ${height}`}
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
              x={(viewport.originX + cameraShift.x) % tileW}
              y={(viewport.originY + cameraShift.y) % tileH}
            >
              <path
                d={`M 0 ${(tileH / 2).toFixed(2)} L ${(tileW / 2).toFixed(
                  2
                )} 0 L ${tileW.toFixed(2)} ${(tileH / 2).toFixed(2)} L ${(
                  tileW / 2
                ).toFixed(2)} ${tileH.toFixed(2)} Z`}
                fill="none"
                stroke="var(--iso-grid)"
                strokeWidth="1"
              />
            </pattern>

            <radialGradient id={gradId} cx="50%" cy="50%" r="54%">
              <stop offset="0%" stopColor="white" stopOpacity="1" />
              <stop offset="72%" stopColor="white" stopOpacity="0.88" />
              <stop offset="100%" stopColor="white" stopOpacity="0.1" />
            </radialGradient>

            <mask id={maskId}>
              <rect width={width} height={height} fill={`url(#${gradId})`} />
            </mask>
          </defs>

          {/* Grille de sol isométrique à fondu périphérique */}
          <rect
            width={width}
            height={height}
            fill={`url(#${patternId})`}
            mask={`url(#${maskId})`}
          />

          <motion.g
            initial={false}
            animate={{ x: cameraShift.x, y: cameraShift.y }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
            }
          >
            {children}
          </motion.g>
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
