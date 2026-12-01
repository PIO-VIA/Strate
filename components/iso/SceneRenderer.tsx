"use client";

import React, { useMemo } from "react";
import {
  IsoCanvas,
  IsoCube,
  IsoLabel,
  IsoPlatform,
  Link as IsoLink,
  Packet,
  type IsoLegendItem,
} from "@/components/iso";
import {
  computeActiveHistory,
  COS_30,
  isoDepthKey,
  resolveElementState,
  SIN_30,
  type ElementState,
  type IsoBounds3D,
  type IsoPoint3D,
  type IsoTone,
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
  /** Désactive le recadrage progressif si l'on souhaite un plan fixe dès l'étape 1 */
  lockCameraToFullBounds?: boolean;
  platforms?: ReadonlyArray<BlueprintPlatform>;
  cubes?: ReadonlyArray<BlueprintCube>;
  links?: ReadonlyArray<BlueprintLink>;
  labels?: ReadonlyArray<BlueprintLabel>;
  /** Ports nommés supplémentaires pour relier Link ou Packet par identifiant */
  anchors?: Record<string, IsoPoint3D>;
  /** Points intermédiaires optionnels pour un trajet de paquet "source->cible" */
  packetRoutes?: Record<string, ReadonlyArray<IsoPoint3D>>;
  legend?: ReadonlyArray<IsoLegendItem>;
  extraSvg?: (ctx: {
    step: Step;
    stepIndex: number;
    stateOf: (id: string) => ElementState;
  }) => React.ReactNode;
};

/**
 * Helper ergonomique pour placer un ticket dans une gouttière externe (gauche, droite, bas, haut)
 * relié à un point précis sur la tranche de l'objet sans gêner les couches supérieures.
 */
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
    (side === "left" || side === "right" ? 96 : side === "bottom" ? 30 : 32);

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

function expandBoundsWithBox(
  acc: { uMin: number; uMax: number; vMin: number; vMax: number },
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number
) {
  const u0 = (x - (y + dy)) * COS_30;
  const u1 = (x + dx - y) * COS_30;
  const v0 = (x + y) * SIN_30 - (z + dz);
  const v1 = (x + dx + (y + dy)) * SIN_30 - z;
  acc.uMin = Math.min(acc.uMin, u0);
  acc.uMax = Math.max(acc.uMax, u1);
  acc.vMin = Math.min(acc.vMin, v0);
  acc.vMax = Math.max(acc.vMax, v1);
}

function expandBoundsWithLabel(
  acc: { uMin: number; uMax: number; vMin: number; vMax: number },
  lbl: BlueprintLabel,
  refScale = 30
) {
  const z = lbl.z ?? 0;
  const fullText = lbl.prefix ? `${lbl.prefix} ${lbl.text}` : lbl.text;
  const halfW = Math.max(28, (fullText.length * 7.1 + 24) / 2);
  const halfH = 15;
  const uCenter = (lbl.x - lbl.y) * COS_30 + (lbl.offsetX ?? 0) / refScale;
  const vCenter = (lbl.x + lbl.y) * SIN_30 - z + (lbl.offsetY ?? 0) / refScale;

  acc.uMin = Math.min(acc.uMin, uCenter - halfW / refScale);
  acc.uMax = Math.max(acc.uMax, uCenter + halfW / refScale);
  acc.vMin = Math.min(acc.vMin, vCenter - halfH / refScale);
  acc.vMax = Math.max(acc.vMax, vCenter + halfH / refScale);
}

function uvRectToIsoBounds(rect: {
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
}): IsoBounds3D {
  if (!Number.isFinite(rect.uMin)) {
    return { minX: -2, maxX: 2, minY: -2, maxY: 2, minZ: 0, maxZ: 2 };
  }
  // Identité algébrique exacte :
  // Si minX = uMin/(2*cos30) + vMin, maxX = uMax/(2*cos30) + vMax,
  //    minY = -uMax/(2*cos30) + vMin, maxY = -uMin/(2*cos30) + vMax, minZ=0, maxZ=0 :
  // alors (minX - maxY)*cos30 = uMin, (maxX - minY)*cos30 = uMax,
  //       (minX + minY)*sin30 = vMin, (maxX + maxY)*sin30 = vMax !
  return {
    minX: rect.uMin / (2 * COS_30) + rect.vMin,
    maxX: rect.uMax / (2 * COS_30) + rect.vMax,
    minY: -rect.uMax / (2 * COS_30) + rect.vMin,
    maxY: -rect.uMin / (2 * COS_30) + rect.vMax,
    minZ: 0,
    maxZ: 0,
  };
}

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

  const currentActive = useMemo(() => new Set(step.active), [step.active]);
  const activeHistory = useMemo(
    () => computeActiveHistory(steps, stepIndex),
    [steps, stepIndex]
  );

  const stateOf = useMemo(
    () => (id: string) => resolveElementState(id, currentActive, activeHistory),
    [currentActive, activeHistory]
  );

  // Carte complète des points d'ancrage 3D (anchors explicites + centre de chaque cube/plateforme)
  const anchorMap = useMemo(() => {
    const map: Record<string, IsoPoint3D> = { ...(blueprint.anchors ?? {}) };
    for (const p of blueprint.platforms ?? []) {
      if (!map[p.id]) {
        map[p.id] = {
          x: p.x + p.dx / 2,
          y: p.y + p.dy / 2,
          z: (p.z ?? 0) + (p.dz ?? 0.28),
        };
      }
    }
    for (const c of blueprint.cubes ?? []) {
      if (!map[c.id]) {
        const dx = c.dx ?? 1.6;
        const dy = c.dy ?? 1.6;
        const dz = c.dz ?? 1.3;
        map[c.id] = {
          x: c.x + dx / 2,
          y: c.y + dy / 2,
          z: (c.z ?? 0) + dz * 0.6,
        };
      }
    }
    return map;
  }, [blueprint.anchors, blueprint.platforms, blueprint.cubes]);

  const resolvePoint = (pt: string | IsoPoint3D): IsoPoint3D => {
    if (typeof pt === "string") {
      return anchorMap[pt] ?? { x: 0, y: 0, z: 0.5 };
    }
    return pt;
  };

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
          { dx: p.dx, dy: p.dy, dz: p.dz ?? 0.28 }
        ),
      });
    }
    for (const c of blueprint.cubes ?? []) {
      list.push({
        kind: "cube",
        item: c,
        depth: isoDepthKey(
          { x: c.x, y: c.y, z: c.z ?? 0 },
          { dx: c.dx ?? 1.6, dy: c.dy ?? 1.6, dz: c.dz ?? 1.3 }
        ),
      });
    }
    list.sort((a, b) => a.depth - b.depth);
    return list;
  }, [blueprint.platforms, blueprint.cubes]);

  // Boîte englobante totale et boîte visible à l'étape courante
  const { fullBounds, focusBounds } = useMemo(() => {
    const fullAcc = {
      uMin: Infinity,
      uMax: -Infinity,
      vMin: Infinity,
      vMax: -Infinity,
    };
    const visAcc = {
      uMin: Infinity,
      uMax: -Infinity,
      vMin: Infinity,
      vMax: -Infinity,
    };

    for (const p of blueprint.platforms ?? []) {
      const z = p.z ?? 0;
      const dz = p.dz ?? 0.28;
      expandBoundsWithBox(fullAcc, p.x, p.y, z, p.dx, p.dy, dz);
      if (activeHistory.has(p.id)) {
        expandBoundsWithBox(visAcc, p.x, p.y, z, p.dx, p.dy, dz);
      }
    }
    for (const c of blueprint.cubes ?? []) {
      const z = c.z ?? 0;
      const dx = c.dx ?? 1.6;
      const dy = c.dy ?? 1.6;
      const dz = (c.dz ?? 1.3) + (c.badge ? 0.5 : 0);
      expandBoundsWithBox(fullAcc, c.x, c.y, z, dx, dy, dz);
      if (activeHistory.has(c.id)) {
        expandBoundsWithBox(visAcc, c.x, c.y, z, dx, dy, dz);
      }
    }
    for (const lbl of blueprint.labels ?? []) {
      expandBoundsWithLabel(fullAcc, lbl);
      const isVisible = lbl.ephemeral
        ? currentActive.has(lbl.id)
        : activeHistory.has(lbl.id);
      if (isVisible) {
        expandBoundsWithLabel(visAcc, lbl);
      }
    }

    const fb = uvRectToIsoBounds(fullAcc);
    const vb = Number.isFinite(visAcc.uMin) ? uvRectToIsoBounds(visAcc) : fb;
    return {
      fullBounds: fb,
      focusBounds: blueprint.lockCameraToFullBounds ? fb : vb,
    };
  }, [
    blueprint.platforms,
    blueprint.cubes,
    blueprint.labels,
    blueprint.lockCameraToFullBounds,
    activeHistory,
    currentActive,
  ]);

  const activePacket = step.packet;
  const packetFrom = activePacket ? resolvePoint(activePacket.from) : null;
  const packetTo = activePacket ? resolvePoint(activePacket.to) : null;
  const packetVia = activePacket
    ? blueprint.packetRoutes?.[`${activePacket.from}->${activePacket.to}`]
    : undefined;

  return (
    <IsoCanvas
      width={blueprint.width ?? 840}
      height={blueprint.height ?? 430}
      bounds={fullBounds}
      focusBounds={focusBounds}
      paddingX={blueprint.paddingX ?? 60}
      paddingY={blueprint.paddingY ?? 36}
      maxScale={blueprint.maxScale ?? 36}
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
            elevateOnActive={entry.item.elevateOnActive}
            shadowDropZ={entry.item.shadowDropZ}
            state={stateOf(entry.item.id)}
          />
        )
      )}

      {/* 2. Liens orientés et tunnels */}
      {(blueprint.links ?? []).map((lnk) => (
        <IsoLink
          key={lnk.id}
          from={resolvePoint(lnk.from)}
          to={resolvePoint(lnk.to)}
          via={lnk.via}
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

      {/* 4. Tickets périphériques (toujours au-dessus des polygones, en gouttière externe) */}
      {(blueprint.labels ?? []).map((lbl) => (
        <IsoLabel
          key={lbl.id}
          x={lbl.x}
          y={lbl.y}
          z={lbl.z}
          offsetX={lbl.offsetX}
          offsetY={lbl.offsetY}
          text={lbl.text}
          prefix={lbl.prefix}
          tone={lbl.tone}
          connectorTo={lbl.connectorTo}
          ephemeral={lbl.ephemeral}
          state={stateOf(lbl.id)}
        />
      ))}

      {/* 5. Paquet animé piloté par step.packet */}
      {activePacket && packetFrom && packetTo && (
        <Packet
          from={packetFrom}
          to={packetTo}
          via={packetVia}
          label={activePacket.label}
          labelOffset={activePacket.labelOffset}
          tone={activePacket.tone ?? "request"}
          shape={activePacket.shape ?? "dot"}
        />
      )}
    </IsoCanvas>
  );
});

