"use client";

import React, {
  createContext,
  useCallback,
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
  bottomOverlay?: React.ReactNode;
  /** Désactive la barre de zoom/pan (utile pour les petites miniatures de sommaire) */
  interactive?: boolean;
  className?: string;
  children: React.ReactNode;
};

const LEGEND_FILL: Record<IsoLegendItem["tone"], string> = {
  request: "var(--iso-pkt-left)",
  response: "var(--iso-ok-left)",
  control: "var(--iso-net-left)",
  encap: "var(--iso-hv-left)",
};

const MIN_ZOOM = 0.65;
const MAX_ZOOM = 3.6;

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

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
  paddingX = 52,
  paddingY = 38,
  maxScale = 46,
  title,
  description,
  gridStep = 1,
  legend,
  topOverlay,
  topActions,
  bottomOverlay,
  interactive,
  className = "",
  children,
}: IsoCanvasProps) {
  const uid = useId().replace(/:/g, "");
  const prefersReduced = useReducedMotion() ?? false;
  const svgRef = useRef<SVGSVGElement | null>(null);

  const isInteractive = interactive ?? width >= 300;

  // État interactif : zoom utilisateur, déplacement (pan), mode molette libre et plein écran
  const [userZoom, setUserZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [wheelActive, setWheelActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    vbPerPxX: number;
    vbPerPxY: number;
  } | null>(null);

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

  // Fenêtre de base calculée automatiquement selon les éléments visibles
  const baseViewBox = useMemo<[number, number, number, number]>(() => {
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

    const floorW = minViewWidth ?? Math.round(width * 0.44);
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

  // Fenêtre finale combinant le cadrage auto + zoom et déplacement utilisateur
  const targetViewBox = useMemo<[number, number, number, number]>(() => {
    const [bx, by, bw, bh] = baseViewBox;
    const baseCx = bx + bw / 2;
    const baseCy = by + bh / 2;
    const finalW = bw / userZoom;
    const finalH = bh / userZoom;
    const cx = baseCx + pan.x;
    const cy = baseCy + pan.y;
    return [cx - finalW / 2, cy - finalH / 2, finalW, finalH];
  }, [baseViewBox, userZoom, pan]);

  const targetVbString = `${targetViewBox[0].toFixed(2)} ${targetViewBox[1].toFixed(
    2
  )} ${targetViewBox[2].toFixed(2)} ${targetViewBox[3].toFixed(2)}`;

  const [initialViewBox] = useState<string>(targetVbString);

  // Interpolation rAF douce sauf pendant un glissement direct à la souris
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const current = parseViewBox(svgEl.getAttribute("viewBox"));
    if (prefersReduced || isDragging || !current) {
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

    const durationMs = 280;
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
  }, [targetViewBox, targetVbString, prefersReduced, isDragging]);

  // Fermeture du plein écran via Échap
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFullscreen]);

  const zoomBy = useCallback((factor: number) => {
    setUserZoom((prev) => clampZoom(Number((prev * factor).toFixed(2))));
  }, []);

  const resetCamera = useCallback(() => {
    setUserZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!isInteractive || e.button !== 0) return;
      const svgEl = svgRef.current;
      if (!svgEl) return;
      const rect = svgEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const vb = parseViewBox(svgEl.getAttribute("viewBox")) ?? targetViewBox;
      dragRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        vbPerPxX: vb[2] / rect.width,
        vbPerPxY: vb[3] / rect.height,
      };
      svgEl.setPointerCapture(e.pointerId);
      setIsDragging(true);
    },
    [isInteractive, pan.x, pan.y, targetViewBox]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = (e.clientX - drag.startClientX) * drag.vbPerPxX;
      const dy = (e.clientY - drag.startClientY) * drag.vbPerPxY;
      setPan({
        x: drag.startPanX - dx,
        y: drag.startPanY - dy,
      });
    },
    []
  );

  const endDrag = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    if (svgRef.current?.hasPointerCapture(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setIsDragging(false);
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<SVGSVGElement>) => {
      if (!isInteractive) return;
      if (!wheelActive && !e.ctrlKey && !e.metaKey) {
        return;
      }
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.16 : 0.86;
      const nextZoom = clampZoom(Number((userZoom * factor).toFixed(2)));
      if (nextZoom === userZoom) return;

      const svgEl = svgRef.current;
      if (svgEl) {
        const rect = svgEl.getBoundingClientRect();
        const rx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ry = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        const [, , bw, bh] = baseViewBox;
        const oldW = bw / userZoom;
        const oldH = bh / userZoom;
        const newW = bw / nextZoom;
        const newH = bh / nextZoom;
        setPan((prev) => ({
          x: prev.x + rx * (oldW - newW),
          y: prev.y + ry * (oldH - newH),
        }));
      }
      setUserZoom(nextZoom);
    },
    [isInteractive, wheelActive, userZoom, baseViewBox]
  );

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (!isInteractive) return;
      if (userZoom >= 2.0) {
        resetCamera();
        return;
      }
      const svgEl = svgRef.current;
      const nextZoom = clampZoom(Number((userZoom * 1.55).toFixed(2)));
      if (svgEl) {
        const rect = svgEl.getBoundingClientRect();
        const rx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ry = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        const [, , bw, bh] = baseViewBox;
        setPan((prev) => ({
          x: prev.x + rx * (bw / userZoom - bw / nextZoom),
          y: prev.y + ry * (bh / userZoom - bh / nextZoom),
        }));
      }
      setUserZoom(nextZoom);
    },
    [isInteractive, userZoom, baseViewBox, resetCamera]
  );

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
  const isModifiedView =
    Math.abs(userZoom - 1) > 0.02 ||
    Math.abs(pan.x) > 2 ||
    Math.abs(pan.y) > 2;

  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-3 sm:inset-6 z-50 flex flex-col overflow-hidden rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-2xl"
          : `relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-canvas)] ${className}`
      }
    >
      {(topOverlay || topActions || isFullscreen) && (
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-2 px-3.5 pt-3.5 sm:px-4 sm:pt-4 pointer-events-none">
          <div className="pointer-events-auto flex-1 min-w-0">{topOverlay}</div>
          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
            {topActions}
            {isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="btn-tactile rounded-lg bg-[var(--accent)] px-2.5 py-1.5 font-mono text-xs font-bold text-[var(--accent-fg)] cursor-pointer"
              >
                ✕ Fermer (Échap)
              </button>
            )}
          </div>
        </div>
      )}

      <div
        className={`relative ${isFullscreen ? "flex-1 min-h-0 flex items-center" : ""}`}
      >
        <IsoContext.Provider value={ctxValue}>
          <svg
            ref={svgRef}
            viewBox={initialViewBox}
            role="img"
            aria-label={title}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onWheel={handleWheel}
            onDoubleClick={handleDoubleClick}
            className={`block select-none touch-pan-y ${
              isFullscreen ? "h-full w-full" : "h-auto w-full"
            } ${
              isInteractive
                ? isDragging
                  ? "cursor-grabbing"
                  : "cursor-grab"
                : ""
            }`}
          >
            {/* Remarque : pas de <title> dans le SVG pour éviter l'infobulle native du navigateur au survol */}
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
              x={-3200}
              y={-3200}
              width={7600}
              height={7600}
              fill={`url(#${patternId})`}
            />

            {children}
          </svg>
        </IsoContext.Provider>
      </div>

      {/* Barre inférieure : Bandeau flux actif + Légende + Contrôles de Zoom / Pan */}
      {(bottomOverlay || (legend && legend.length > 0) || isInteractive) && (
        <div className="flex flex-col gap-2 border-t border-[var(--border)]/60 bg-[var(--bg-elevated)]/70 px-3.5 py-2.5 sm:px-4">
          {bottomOverlay ? <div>{bottomOverlay}</div> : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3.5 font-mono text-[11px] text-[var(--fg-muted)]">
              {legend &&
                legend.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--iso-stroke)]"
                      style={{ backgroundColor: LEGEND_FILL[item.tone] }}
                    />
                    <span>{item.label}</span>
                  </span>
                ))}
            </div>

            {isInteractive && (
              <div
                aria-label="Contrôles de zoom et de navigation du schéma"
                className="flex flex-wrap items-center gap-1 font-mono text-[11px]"
              >
                <span className="hidden md:inline mr-1.5 text-[10px] text-[var(--fg-muted)]">
                  Glisser pour déplacer · Double-clic ou Ctrl+Molette
                </span>

                <button
                  type="button"
                  onClick={() => zoomBy(0.8)}
                  disabled={userZoom <= MIN_ZOOM + 0.01}
                  title="Dézoomer"
                  aria-label="Dézoomer le schéma"
                  className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 font-bold text-[var(--fg)] hover:border-[var(--border-strong)] disabled:opacity-40 cursor-pointer"
                >
                  −
                </button>

                <button
                  type="button"
                  onClick={resetCamera}
                  title={
                    isModifiedView
                      ? "Réinitialiser le cadrage automatique"
                      : "Cadrage automatique (100 %)"
                  }
                  className={`rounded-md border px-2 py-1 font-semibold cursor-pointer ${
                    isModifiedView
                      ? "border-[var(--border-strong)] bg-[var(--warn-soft)] text-[var(--warn-fg)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                  }`}
                >
                  {isModifiedView
                    ? `↺ ${Math.round(userZoom * 100)} %`
                    : "100 %"}
                </button>

                <button
                  type="button"
                  onClick={() => zoomBy(1.25)}
                  disabled={userZoom >= MAX_ZOOM - 0.01}
                  title="Zoomer"
                  aria-label="Zoomer dans le schéma"
                  className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 font-bold text-[var(--fg)] hover:border-[var(--border-strong)] disabled:opacity-40 cursor-pointer"
                >
                  +
                </button>

                <button
                  type="button"
                  onClick={() => setWheelActive((v) => !v)}
                  aria-pressed={wheelActive}
                  title="Activer ou désactiver le zoom direct à la molette"
                  className={`rounded-md border px-2 py-1 font-semibold cursor-pointer ${
                    wheelActive
                      ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  🔍 Molette
                </button>

                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  aria-pressed={isFullscreen}
                  title={
                    isFullscreen
                      ? "Quitter le mode plein écran (Échap)"
                      : "Agrandir le schéma en plein écran"
                  }
                  className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {isFullscreen ? "⤢ Réduire" : "⛶ Agrandir"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
