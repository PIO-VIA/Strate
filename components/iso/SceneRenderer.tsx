"use client";

import React, { useMemo } from "react";
import {
  IsoCanvas,
  IsoCube,
  IsoLabel,
  IsoPlatform,
  Link as IsoLink,
  Packet,
  type CubeIconKind,
  type IsoLegendItem,
} from "@/components/iso";
import { getIsoLabelDimensions } from "@/components/iso/IsoLabel";
import {
  clipRayExitPolygon,
  computeActiveHistory,
  DEFAULT_ISO_SCALE,
  getCuboidFaces,
  isoDepthKey,
  projectIso,
  rectOverlapsSegment,
  rectsOverlap,
  resolveElementState,
  segmentsProperlyIntersect,
  type CuboidGeometry,
  type ElementState,
  type IsoPoint3D,
  type IsoTone,
  type IsoViewport,
  type Point2D,
  type Rect2D,
} from "@/lib/iso";
import type { Step } from "@/content/types";

export type BlueprintPlatform = {
  id: string;
  x: number;
  y: number;
  z?: number;
  dx: number;
  dy: number;
  dz?: number;
  tone?: IsoTone;
  dashed?: boolean;
  elevateOnActive?: boolean;
  shadowDropZ?: number;
  label?: string;
  sublabel?: string;
};

export type BlueprintCube = {
  id: string;
  x: number;
  y: number;
  z?: number;
  dx?: number;
  dy?: number;
  dz?: number;
  tone?: IsoTone;
  label?: string;
  sublabel?: string;
  badge?: string;
  icon?: CubeIconKind;
  elevateOnActive?: boolean;
  shadowDropZ?: number;
};

export type BlueprintLink = {
  id: string;
  from: string | IsoPoint3D;
  to: string | IsoPoint3D;
  via?: ReadonlyArray<IsoPoint3D>;
  dashed?: boolean;
  bidirectional?: boolean;
  arrowEnd?: boolean;
  label?: string;
};

export type BlueprintLabel = {
  id: string;
  x: number;
  y: number;
  z?: number;
  offsetX?: number;
  offsetY?: number;
  text: string;
  prefix?: string;
  tone?: "default" | IsoTone;
  connectorTo?: IsoPoint3D;
  ephemeral?: boolean;
};

export type SceneBlueprint = {
  title: string;
  description?: string;
  width?: number;
  height?: number;
  maxScale?: number;
  paddingX?: number;
  paddingY?: number;
  lockCameraToFullBounds?: boolean;
  platforms?: ReadonlyArray<BlueprintPlatform>;
  cubes?: ReadonlyArray<BlueprintCube>;
  links?: ReadonlyArray<BlueprintLink>;
  labels?: ReadonlyArray<BlueprintLabel>;
  anchors?: Record<string, IsoPoint3D>;
  packetRoutes?: Record<string, ReadonlyArray<IsoPoint3D>>;
  legend?: ReadonlyArray<IsoLegendItem>;
  extraSvg?: (ctx: {
    step: Step;
    stepIndex: number;
    stateOf: (id: string) => ElementState;
  }) => React.ReactNode;
};

export function gutterLabel(opts: {
  id: string;
  target: IsoPoint3D;
  side: "left" | "right" | "bottom" | "top";
  distance?: number;
  offsetY?: number;
  offsetX?: number;
  text: string;
  prefix?: string;
  tone?: "default" | IsoTone;
  ephemeral?: boolean;
}): BlueprintLabel {
  const {
    id,
    target,
    side,
    distance,
    offsetX = 0,
    offsetY = 0,
    text,
    prefix,
    tone,
    ephemeral,
  } = opts;
  const d =
    distance ??
    (side === "left" || side === "right" ? 96 : side === "bottom" ? 32 : 34);

  const ox =
    side === "left" ? -d + offsetX : side === "right" ? d + offsetX : offsetX;
  const oy =
    side === "top" ? -d + offsetY : side === "bottom" ? d + offsetY : offsetY;

  return {
    id,
    x: target.x,
    y: target.y,
    z: target.z ?? 0,
    offsetX: ox,
    offsetY: oy,
    text,
    prefix,
    tone,
    connectorTo: target,
    ephemeral,
  };
}

function mergeRect(acc: Rect2D, r: Rect2D) {
  acc.minX = Math.min(acc.minX, r.minX);
  acc.maxX = Math.max(acc.maxX, r.maxX);
  acc.minY = Math.min(acc.minY, r.minY);
  acc.maxY = Math.max(acc.maxY, r.maxY);
}

function mergePoint(acc: Rect2D, p: Point2D, pad = 10) {
  acc.minX = Math.min(acc.minX, p.x - pad);
  acc.maxX = Math.max(acc.maxX, p.x + pad);
  acc.minY = Math.min(acc.minY, p.y - pad);
  acc.maxY = Math.max(acc.maxY, p.y + pad);
}

const CANDIDATE_ANGLES_DEG = [
  180, 0, 90, -90, 152, -152, 28, -28, 125, -125, 55, -55,
];
const CANDIDATE_RADII = [75, 110, 148, 190, 235];

export type SceneRendererProps = {
  blueprint: SceneBlueprint;
  steps: ReadonlyArray<Step>;
  stepIndex: number;
  topOverlay?: React.ReactNode;
  topActions?: React.ReactNode;
};

export const SceneRenderer = React.memo(function SceneRenderer({
  blueprint,
  steps,
  stepIndex,
  topOverlay,
  topActions,
}: SceneRendererProps) {
  const step = steps[stepIndex] ?? steps[0];
  const canvasW = blueprint.width ?? 840;
  const canvasH = blueprint.height ?? 460;

  // Espace monde fixe généreux : c'est le viewBox de IsoCanvas qui zoome et centre dynamiquement !
  const worldViewport = useMemo<Required<IsoViewport>>(
    () => ({
      scale: DEFAULT_ISO_SCALE,
      originX: canvasW / 2,
      originY: Math.round(canvasH * 0.54),
    }),
    [canvasW, canvasH]
  );

  const currentActive = useMemo(() => new Set(step.active), [step.active]);
  const activeHistory = useMemo(
    () => computeActiveHistory(steps, stepIndex),
    [steps, stepIndex]
  );

  const stateOf = useMemo(
    () => (id: string) => resolveElementState(id, currentActive, activeHistory),
    [currentActive, activeHistory]
  );

  // Carte complète des points d'ancrage 3D + géométrie 2D de tous les volumes pour la découpe des flèches
  const { anchorMap, volumeGeomMap } = useMemo(() => {
    const aMap: Record<string, IsoPoint3D> = { ...(blueprint.anchors ?? {}) };
    const gMap = new Map<
      string,
      { faces: CuboidGeometry; clipArrows: boolean; isObstacleCube: boolean }
    >();

    for (const p of blueprint.platforms ?? []) {
      const z = p.z ?? 0;
      const dz = p.dz ?? 0.3;
      if (!aMap[p.id]) {
        aMap[p.id] = {
          x: p.x + p.dx / 2,
          y: p.y + p.dy / 2,
          z: z + dz * 0.6,
        };
      }
      const faces = getCuboidFaces(
        { x: p.x, y: p.y, z },
        { dx: p.dx, dy: p.dy, dz },
        worldViewport,
        p.shadowDropZ,
        8.5
      );
      // Les dalles empilées (ex: couches OSI, p.dx <= 2.6) découpent aussi proprement leurs flèches
      const isCompactSlab = p.dx <= 2.7 && p.dy <= 2.7;
      gMap.set(p.id, {
        faces,
        clipArrows: isCompactSlab,
        isObstacleCube: isCompactSlab && z > 0.1,
      });
    }

    for (const c of blueprint.cubes ?? []) {
      const z = c.z ?? 0;
      const dx = c.dx ?? 1.7;
      const dy = c.dy ?? 1.7;
      const dz = c.dz ?? 1.38;
      if (!aMap[c.id]) {
        aMap[c.id] = {
          x: c.x + dx / 2,
          y: c.y + dy / 2,
          z: z + dz * 0.55,
        };
      }
      const faces = getCuboidFaces(
        { x: c.x, y: c.y, z },
        { dx, dy, dz },
        worldViewport,
        c.shadowDropZ,
        dz >= 0.85 ? 12 : 6.5
      );
      gMap.set(c.id, {
        faces,
        clipArrows: true,
        isObstacleCube: true,
      });
    }

    return { anchorMap: aMap, volumeGeomMap: gMap };
  }, [blueprint.anchors, blueprint.platforms, blueprint.cubes, worldViewport]);

  // Tri du peintre automatique (arrière -> avant, bas -> haut)
  const sortedVolumes = useMemo(() => {
    type VolumeEntry =
      | { kind: "platform"; item: BlueprintPlatform; depth: number }
      | { kind: "cube"; item: BlueprintCube; depth: number };

    const list: VolumeEntry[] = [];
    for (const p of blueprint.platforms ?? []) {
      list.push({
        kind: "platform",
        item: p,
        depth: isoDepthKey(
          { x: p.x, y: p.y, z: p.z ?? 0 },
          { dx: p.dx, dy: p.dy, dz: p.dz ?? 0.3 }
        ),
      });
    }
    for (const c of blueprint.cubes ?? []) {
      list.push({
        kind: "cube",
        item: c,
        depth: isoDepthKey(
          { x: c.x, y: c.y, z: c.z ?? 0 },
          { dx: c.dx ?? 1.7, dy: c.dy ?? 1.7, dz: c.dz ?? 1.38 }
        ),
      });
    }
    list.sort((a, b) => a.depth - b.depth);
    return list;
  }, [blueprint.platforms, blueprint.cubes]);

  // Découpe 2D d'une polyligne [from -> ...via -> to] aux frontières externes des cubes source et cible
  const clipPolylineEndpoints = useMemo(() => {
    const resolve3D = (pt: string | IsoPoint3D): IsoPoint3D =>
      typeof pt === "string" ? anchorMap[pt] ?? { x: 0, y: 0, z: 0.5 } : pt;

    return (
      from: string | IsoPoint3D,
      to: string | IsoPoint3D,
      via?: ReadonlyArray<IsoPoint3D>
    ): Point2D[] => {
      const raw3d = [resolve3D(from), ...(via ?? []), resolve3D(to)];
      const pts = raw3d.map((p) => projectIso(p, worldViewport));
      if (pts.length < 2) return pts;

      // Découpe côté départ
      if (typeof from === "string") {
        const srcVol = volumeGeomMap.get(from);
        if (srcVol?.clipArrows) {
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (dist > 28) {
            const exited = clipRayExitPolygon(
              pts[0],
              pts[1],
              srcVol.faces.outlinePoints,
              5.5
            );
            if (exited) pts[0] = exited;
          }
        }
      }

      // Découpe côté arrivée (pour poser la pointe de flèche juste devant la bordure du cube)
      if (typeof to === "string") {
        const dstVol = volumeGeomMap.get(to);
        const last = pts.length - 1;
        if (dstVol?.clipArrows) {
          const dist = Math.hypot(
            pts[last].x - pts[last - 1].x,
            pts[last].y - pts[last - 1].y
          );
          if (dist > 28) {
            const entered = clipRayExitPolygon(
              pts[last],
              pts[last - 1],
              dstVol.faces.outlinePoints,
              7
            );
            if (entered) pts[last] = entered;
          }
        }
      }

      return pts;
    };
  }, [anchorMap, volumeGeomMap, worldViewport]);

  // Résolution coordonnée des flèches, du paquet, des tickets sans collision et du zoom caméra
  const layout = useMemo(() => {
    // 1. Obstacles 2D : tous les cubes visibles + toutes les plateformes visibles (avec leur légende inférieure)
    const visibleCubeRects: Rect2D[] = [];
    const visibleVolumeRects: Rect2D[] = [];
    for (const c of blueprint.cubes ?? []) {
      if (activeHistory.has(c.id)) {
        const geom = volumeGeomMap.get(c.id);
        if (geom) {
          visibleCubeRects.push(geom.faces.bbox);
          visibleVolumeRects.push({
            ...geom.faces.bbox,
            minY: geom.faces.bbox.minY - (c.badge ? 18 : 0),
          });
        }
      }
    }
    for (const p of blueprint.platforms ?? []) {
      if (activeHistory.has(p.id)) {
        const geom = volumeGeomMap.get(p.id);
        if (geom) {
          if (geom.isObstacleCube) {
            visibleCubeRects.push(geom.faces.bbox);
          }
          visibleVolumeRects.push({
            ...geom.faces.bbox,
            maxY: geom.faces.bbox.maxY + (p.label ? 30 : 0),
          });
        }
      }
    }

    // 2. Polylignes découpées des liens + placement dégagé de leurs mini-badges
    const resolvedLinks = (blueprint.links ?? []).map((lnk) => {
      const pts = clipPolylineEndpoints(lnk.from, lnk.to, lnk.via);
      const visible = activeHistory.has(lnk.id);

      let labelPos: Point2D | undefined;
      let labelRect: Rect2D | undefined;
      if (lnk.label && pts.length >= 2) {
        const midIdx = Math.floor((pts.length - 1) / 2);
        const a = pts[midIdx];
        const b = pts[Math.min(midIdx + 1, pts.length - 1)];
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;

        const pillW = Math.max(48, Math.round(lnk.label.length * 6.7 + 16));
        const candA: Point2D = { x: mx + nx * 16, y: my + ny * 16 };
        const candB: Point2D = { x: mx - nx * 16, y: my - ny * 16 };
        const rectOf = (c: Point2D): Rect2D => ({
          minX: c.x - pillW / 2,
          maxX: c.x + pillW / 2,
          minY: c.y - 9.5,
          maxY: c.y + 9.5,
        });
        const hitsA = visibleCubeRects.filter((r) =>
          rectsOverlap(rectOf(candA), r, 3)
        ).length;
        const hitsB = visibleCubeRects.filter((r) =>
          rectsOverlap(rectOf(candB), r, 3)
        ).length;

        labelPos =
          hitsA < hitsB
            ? candA
            : hitsB < hitsA
              ? candB
              : candA.y <= candB.y
                ? candA
                : candB;
        labelRect = rectOf(labelPos);
      }

      return { lnk, pts, visible, labelPos, labelRect };
    });

    // Segments de flèches visibles (pour empêcher les tickets de se poser dessus !)
    const visibleSegments: Array<{ a: Point2D; b: Point2D }> = [];
    const occupiedPillRects: Rect2D[] = [];
    for (const rl of resolvedLinks) {
      if (!rl.visible) continue;
      for (let i = 0; i < rl.pts.length - 1; i++) {
        visibleSegments.push({ a: rl.pts[i], b: rl.pts[i + 1] });
      }
      if (rl.labelRect) {
        occupiedPillRects.push(rl.labelRect);
      }
    }

    // 3. Trajet 2D découpé du paquet actif
    let packetPts: Point2D[] | null = null;
    if (step.packet) {
      const via =
        blueprint.packetRoutes?.[`${step.packet.from}->${step.packet.to}`];
      packetPts = clipPolylineEndpoints(step.packet.from, step.packet.to, via);
      for (let i = 0; i < packetPts.length - 1; i++) {
        visibleSegments.push({ a: packetPts[i], b: packetPts[i + 1] });
      }
    }

    // 4. Solveur 2D anti-collision pour les tickets (IsoLabel)
    const resolvedLabels = (blueprint.labels ?? []).map((lbl) => {
      const rawAnchor = projectIso(
        { x: lbl.x, y: lbl.y, z: lbl.z ?? 0 },
        worldViewport
      );
      const desired: Point2D = {
        x: rawAnchor.x + (lbl.offsetX ?? 0),
        y: rawAnchor.y + (lbl.offsetY ?? 0),
      };
      const target2D = lbl.connectorTo
        ? projectIso(lbl.connectorTo, worldViewport)
        : null;

      const isVisible = lbl.ephemeral
        ? currentActive.has(lbl.id)
        : activeHistory.has(lbl.id);

      if (!isVisible) {
        return { lbl, pos: desired, target: target2D, visible: false, rect: null };
      }

      const { width: w, height: h } = getIsoLabelDimensions(lbl.text, lbl.prefix);
      const makeRect = (c: Point2D): Rect2D => ({
        minX: c.x - w / 2,
        maxX: c.x + w / 2,
        minY: c.y - h / 2,
        maxY: c.y + h / 2,
      });

      const scorePos = (c: Point2D): number => {
        const r = makeRect(c);
        let penalty = Math.hypot(c.x - desired.x, c.y - desired.y) * 0.35;

        for (const cr of visibleVolumeRects) {
          if (rectsOverlap(r, cr, 10)) {
            penalty += 12000;
          }
        }
        for (const pr of occupiedPillRects) {
          if (rectsOverlap(r, pr, 8)) {
            penalty += 15000;
          }
        }
        for (const seg of visibleSegments) {
          if (rectOverlapsSegment(r, seg.a, seg.b, 8)) {
            penalty += 9500;
          }
          if (
            target2D &&
            segmentsProperlyIntersect(c, target2D, seg.a, seg.b)
          ) {
            penalty += 2400;
          }
        }
        return penalty;
      };

      let bestPos = desired;
      let bestScore = scorePos(desired);

      // Si la position initiale touche un cube, une flèche ou un autre ticket, on cherche le créneau dégagé le plus proche
      if (bestScore >= 1000) {
        const pivot = target2D ?? desired;
        for (const radius of CANDIDATE_RADII) {
          for (const deg of CANDIDATE_ANGLES_DEG) {
            const rad = (deg * Math.PI) / 180;
            const cand: Point2D = {
              x: pivot.x + Math.cos(rad) * (radius + w * 0.35),
              y: pivot.y + Math.sin(rad) * radius,
            };
            const sc = scorePos(cand);
            if (sc < bestScore) {
              bestScore = sc;
              bestPos = cand;
            }
          }
        }
      }

      const finalRect = makeRect(bestPos);
      occupiedPillRects.push(finalRect);
      return {
        lbl,
        pos: bestPos,
        target: target2D,
        visible: true,
        rect: finalRect,
      };
    });

    // 5. Boîte englobante 2D exacte de tout ce qui est visible à l'étape courante -> pilote le zoom caméra !
    const visRect: Rect2D = {
      minX: Infinity,
      maxX: -Infinity,
      minY: Infinity,
      maxY: -Infinity,
    };
    const fullRect: Rect2D = {
      minX: Infinity,
      maxX: -Infinity,
      minY: Infinity,
      maxY: -Infinity,
    };

    for (const p of blueprint.platforms ?? []) {
      const g = volumeGeomMap.get(p.id);
      if (!g) continue;
      const box = {
        ...g.faces.bbox,
        maxY: g.faces.bbox.maxY + (p.label ? 28 : 0),
      };
      mergeRect(fullRect, box);
      if (activeHistory.has(p.id)) {
        mergeRect(visRect, box);
      }
    }

    for (const c of blueprint.cubes ?? []) {
      const g = volumeGeomMap.get(c.id);
      if (!g) continue;
      const box = {
        ...g.faces.bbox,
        minY: g.faces.bbox.minY - (c.badge ? 22 : 0),
      };
      mergeRect(fullRect, box);
      if (activeHistory.has(c.id)) {
        mergeRect(visRect, box);
      }
    }

    for (const rl of resolvedLinks) {
      for (const pt of rl.pts) {
        mergePoint(fullRect, pt, 8);
        if (rl.visible) mergePoint(visRect, pt, 8);
      }
      if (rl.visible && rl.labelRect) {
        mergeRect(visRect, rl.labelRect);
      }
    }

    if (packetPts) {
      for (const pt of packetPts) {
        mergePoint(visRect, pt, 34);
      }
    }

    // Inclut la réserve d'espace d'un éventuel cartouche extraSvg (ex: oscilloscope couche 1)
    if (blueprint.extraSvg) {
      mergeRect(visRect, fullRect);
    }

    for (const item of resolvedLabels) {
      if (item.visible && item.rect) {
        mergeRect(visRect, item.rect);
      }
    }

    const activeCameraRect = Number.isFinite(visRect.minX)
      ? visRect
      : Number.isFinite(fullRect.minX)
        ? fullRect
        : { minX: 180, maxX: 660, minY: 80, maxY: 380 };

    return {
      resolvedLinks,
      resolvedLabels,
      packetPts,
      cameraRect: activeCameraRect,
    };
  }, [
    blueprint,
    activeHistory,
    currentActive,
    volumeGeomMap,
    clipPolylineEndpoints,
    worldViewport,
    step.packet,
  ]);

  const activePacket = step.packet;
  const resolvePoint3D = (pt: string | IsoPoint3D): IsoPoint3D =>
    typeof pt === "string" ? anchorMap[pt] ?? { x: 0, y: 0, z: 0.5 } : pt;

  return (
    <IsoCanvas
      width={canvasW}
      height={canvasH}
      scale={worldViewport.scale}
      originX={worldViewport.originX}
      originY={worldViewport.originY}
      cameraRect={layout.cameraRect}
      minViewWidth={Math.round(canvasW * 0.38)}
      paddingX={40}
      paddingY={30}
      title={blueprint.title}
      description={blueprint.description}
      legend={blueprint.legend}
      topOverlay={topOverlay}
      topActions={topActions}
    >
      {/* 1. Volumes 3D triés de l'arrière vers l'avant */}
      {sortedVolumes.map((entry) =>
        entry.kind === "platform" ? (
          <IsoPlatform
            key={entry.item.id}
            x={entry.item.x}
            y={entry.item.y}
            z={entry.item.z}
            dx={entry.item.dx}
            dy={entry.item.dy}
            dz={entry.item.dz}
            tone={entry.item.tone}
            dashed={entry.item.dashed}
            elevateOnActive={entry.item.elevateOnActive}
            shadowDropZ={entry.item.shadowDropZ}
            label={entry.item.label}
            sublabel={entry.item.sublabel}
            state={stateOf(entry.item.id)}
          />
        ) : (
          <IsoCube
            key={entry.item.id}
            x={entry.item.x}
            y={entry.item.y}
            z={entry.item.z}
            dx={entry.item.dx}
            dy={entry.item.dy}
            dz={entry.item.dz}
            tone={entry.item.tone}
            label={entry.item.label}
            sublabel={entry.item.sublabel}
            badge={entry.item.badge}
            icon={entry.item.icon}
            elevateOnActive={entry.item.elevateOnActive}
            shadowDropZ={entry.item.shadowDropZ}
            state={stateOf(entry.item.id)}
          />
        )
      )}

      {/* 2. Liens orientés découpés proprement aux bordures des cubes */}
      {layout.resolvedLinks.map(({ lnk, pts, labelPos }) => (
        <IsoLink
          key={lnk.id}
          from={resolvePoint3D(lnk.from)}
          to={resolvePoint3D(lnk.to)}
          via={lnk.via}
          screenPoints={pts}
          screenLabelPos={labelPos}
          dashed={lnk.dashed}
          bidirectional={lnk.bidirectional}
          arrowEnd={lnk.arrowEnd}
          label={lnk.label}
          state={stateOf(lnk.id)}
        />
      ))}

      {/* 3. Dessin SVG spécifique éventuel (signaux couche 1, annotations...) */}
      {blueprint.extraSvg
        ? blueprint.extraSvg({ step, stepIndex, stateOf })
        : null}

      {/* 4. Tickets résolus sans collision avec ni cubes ni flèches */}
      {layout.resolvedLabels.map(({ lbl, pos, target }) => (
        <IsoLabel
          key={lbl.id}
          x={lbl.x}
          y={lbl.y}
          z={lbl.z}
          offsetX={lbl.offsetX}
          offsetY={lbl.offsetY}
          screenPos={pos}
          screenTarget={target}
          text={lbl.text}
          prefix={lbl.prefix}
          tone={lbl.tone}
          connectorTo={lbl.connectorTo}
          ephemeral={lbl.ephemeral}
          state={stateOf(lbl.id)}
        />
      ))}

      {/* 5. Paquet animé le long du chemin découpé entre les cubes */}
      {activePacket && layout.packetPts && (
        <Packet
          from={resolvePoint3D(activePacket.from)}
          to={resolvePoint3D(activePacket.to)}
          screenWaypoints={layout.packetPts}
          label={activePacket.label}
          labelOffset={activePacket.labelOffset}
          tone={activePacket.tone ?? "request"}
          shape={activePacket.shape ?? "dot"}
        />
      )}
    </IsoCanvas>
  );
});
