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
  type PacketTone,
} from "@/components/iso";
import { getIsoLabelDimensions } from "@/components/iso/IsoLabel";
import {
  clipRayExitPolygon,
  computeActiveHistory,
  DEFAULT_ISO_SCALE,
  getCuboidFaces,
  projectIso,
  rectOverlapsSegment,
  rectsOverlap,
  resolveElementState,
  segmentsProperlyIntersect,
  sortIsoVolumes,
  TONE_VARS,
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

const ANCHOR_DISPLAY_NAMES: Record<string, string> = {
  "a-l1": "Machine A · L1 Physique",
  "a-l2": "Machine A · L2 Liaison",
  "a-l3": "Machine A · L3 Réseau",
  "a-l4": "Machine A · L4 Transport",
  "a-l5": "Machine A · L5 Session",
  "a-l6": "Machine A · L6 Présentation",
  "a-l7": "Machine A · L7 Application",
  "b-l1": "Serveur B · L1 Physique",
  "b-l2": "Serveur B · L2 Liaison",
  "b-l3": "Serveur B · L3 Réseau",
  "b-l4": "Serveur B · L4 Transport",
  "b-l5": "Serveur B · L5 Session",
  "b-l6": "Serveur B · L6 Présentation",
  "b-l7": "Serveur B · L7 Application",
  "a-lane-top": "Machine A · Pile haute (L7–L5)",
  "a-lane-mid": "Machine A · Pile transport/IP (L4–L3)",
  "a-lane-bot": "Machine A · Pile liaison/PHY (L2–L1)",
  "b-lane-top": "Serveur B · Pile haute (L5–L7)",
  "b-lane-mid": "Serveur B · Pile transport/IP (L3–L4)",
  "b-lane-bot": "Serveur B · Pile liaison/PHY (L1–L2)",
  "osi-l1": "L1 · Physique",
  "osi-l2": "L2 · Liaison",
  "osi-l3": "L3 · Réseau",
  "osi-l4": "L4 · Transport",
  "osi-l5": "L5 · Session",
  "osi-l6": "L6 · Présentation",
  "osi-l7": "L7 · Application",
  "tcpip-app": "TCP/IP · Application",
  "tcpip-internet": "TCP/IP · Internet",
  "guest-ring0": "Ring 0 Invité (Noyau)",
  "guest-r0-port": "Ring 0 Invité (Trap)",
  "emu-qemu": "Émulateur QEMU (e1000)",
  "virtio-ring": "Virtqueue (Anneau partagé RAM)",
  "ept-table": "Tables EPT / NPT",
  "tlb-fast-in": "TLB CPU (Entrée)",
  "tlb-fast-out": "TLB CPU (Hit VPID)",
  "hw-core": "CPU Physique (Hôte)",
  "vmm-p1": "Hyperviseur (Port vCPU 1)",
  "vmm-p3": "Hyperviseur (Port vCPU 3)",
  "t1-hw-port": "Matériel Bare-Metal",
  "t2-hw-port": "Matériel via OS Hôte",
  "nic-p2": "NIC Physique (pNIC)",
  "nic-p3": "NIC SR-IOV (VF 0)",
  "ct-overlayfs": "OverlayFS (CoW)",
  "kern-sys-port": "Noyau Linux Hôte",
  "client-req": "Requête Utilisateur",
  "lib-hub": "Bibliothèques partagées (/usr/lib)",
  "port-a": "Émetteur A",
  "port-b": "Récepteur B",
  "port-a-out": "Sortie Machine A",
  "port-b-in": "Entrée Serveur B",
  "port-app-b": "Application Serveur B",
  "port-rx-out": "Couche Transport RX",
  "port-udp-a": "Socket UDP A",
  "port-udp-b": "Socket UDP B",
  "port-r1-in": "Routeur 1 (Entrée)",
  "port-r1-out": "Routeur 1 (Sortie)",
  "port-r2-in": "Routeur 2 (Entrée)",
  "port-r2-out": "Routeur 2 (Sortie)",
  "port-nic-a": "Interface NIC A",
  "port-nic-gw": "Passerelle (Gateway)",
  "port-mac-tx": "Contrôleur MAC TX",
  "port-phy-tx-in": "Entrée PHY TX",
  "port-phy-tx": "Émetteur PHY TX",
  "port-copper-mid": "Câble Cuivre (1000BASE-T)",
  "port-fiber-mid": "Fibre Optique",
  "port-phy-rx": "Récepteur PHY RX",
  "port-phy-rx-out": "Sortie PHY RX",
  "port-mac-rx": "Contrôleur MAC RX",
  "wire-out": "Médium Physique",
  "port-vm-tx": "vNIC VM (virtio-net)",
  "port-vq-in": "Entrée virtqueue TX",
  "port-vq-out": "Sortie virtqueue TX",
  "port-tap-in": "Interface tap0",
  "port-tap-out": "Sortie vhost-net",
  "port-br0-in": "Pont virtuel br0",
  "port-pnic-phy": "Carte physique ens3",
  "port-tor-in": "Switch ToR",
  "p41-cli-out": "CLI / Console Cloud",
  "p41-api-in": "API Control Plane",
  "p41-api-prov": "Orchestrateur Cloud",
  "p41-hv-in": "Pool Hyperviseurs",
  "p41-hv-meter": "Télémétrie Hyperviseur",
  "p41-meter-in": "Moteur Metering",
  "p41-net-client": "Client HTTPS",
  "p41-vma1-in": "Instance VM-A1",
  "stair-onprem": "Pile On-Premises",
  "stair-saas": "Pile SaaS",
  "cpe-vpn": "Passerelle CPE (IPsec)",
  "vgw-vpn": "Passerelle VGW (IPsec)",
  "cpe-dx": "Routeur CPE (Fibre dédiée)",
  "vgw-dx": "Passerelle Direct Connect",
  "burst-port": "Charge Bursting",
  "db-port": "Base de données",
};

const PACKET_WIRE_COLOR: Record<PacketTone, string> = {
  request: "var(--iso-pkt-left)",
  response: "var(--iso-ok-left)",
  control: "var(--iso-net-left)",
  encap: "var(--iso-hv-left)",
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

function buildExternalArcWaypoints(
  pStart: Point2D,
  pEnd: Point2D,
  srcPoly: ReadonlyArray<Point2D> | undefined,
  dstPoly: ReadonlyArray<Point2D> | undefined,
  obstacleRects: ReadonlyArray<Rect2D>,
  sampleCount = 11
): { curvePoints: Point2D[]; controlPoints3: [Point2D, Point2D, Point2D] } {
  const dx = pEnd.x - pStart.x;
  const dy = pEnd.y - pStart.y;
  const dist = Math.hypot(dx, dy);

  let ux = dist > 4 ? -dy / dist : 1;
  let uy = dist > 4 ? dx / dist : 0;
  if (Math.abs(ux) < 0.45) {
    ux = ux >= 0 ? 0.92 : -0.92;
    uy = uy * 0.35;
  }

  const testSide = (sign: 1 | -1) => {
    const outDir = { x: pStart.x + ux * sign * 90, y: pStart.y + uy * sign * 90 };
    const exitPt = srcPoly
      ? clipRayExitPolygon(pStart, outDir, srcPoly, 4) ?? {
          x: pStart.x + ux * sign * 28,
          y: pStart.y + uy * sign * 28,
        }
      : pStart;

    const inDir = { x: pEnd.x + ux * sign * 90, y: pEnd.y + uy * sign * 90 };
    const enterPt = dstPoly
      ? clipRayExitPolygon(pEnd, inDir, dstPoly, 5) ?? {
          x: pEnd.x + ux * sign * 28,
          y: pEnd.y + uy * sign * 28,
        }
      : pEnd;

    const midX = (exitPt.x + enterPt.x) / 2 + ux * sign * 74;
    const midY = (exitPt.y + enterPt.y) / 2 + uy * sign * 46;
    const ctrl: Point2D = { x: midX, y: midY };

    const hits = obstacleRects.filter(
      (r) =>
        rectOverlapsSegment(r, exitPt, ctrl, 2) ||
        rectOverlapsSegment(r, ctrl, enterPt, 2)
    ).length;

    return { exitPt, ctrl, enterPt, hits };
  };

  const rightOpt = testSide(1);
  const leftOpt = testSide(-1);
  const chosen = rightOpt.hits <= leftOpt.hits ? rightOpt : leftOpt;

  const sampled: Point2D[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const t = i / (sampleCount - 1);
    const omt = 1 - t;
    sampled.push({
      x:
        omt * omt * chosen.exitPt.x +
        2 * omt * t * chosen.ctrl.x +
        t * t * chosen.enterPt.x,
      y:
        omt * omt * chosen.exitPt.y +
        2 * omt * t * chosen.ctrl.y +
        t * t * chosen.enterPt.y,
    });
  }

  return {
    curvePoints: sampled,
    controlPoints3: [chosen.exitPt, chosen.ctrl, chosen.enterPt],
  };
}

const PIN_ANGLES_DEG = [
  180, 0, -140, -40, 140, 40, -90, 90,
];
const PIN_RADII = [28, 44, 62, 84, 110];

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

  const { anchorMap, volumeGeomMap, displayNameMap } = useMemo(() => {
    const aMap: Record<string, IsoPoint3D> = { ...(blueprint.anchors ?? {}) };
    const gMap = new Map<
      string,
      { faces: CuboidGeometry; clipArrows: boolean; isObstacleCube: boolean }
    >();
    const nMap: Record<string, string> = { ...ANCHOR_DISPLAY_NAMES };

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
      if (p.label) {
        nMap[p.id] = p.label;
      }
      const faces = getCuboidFaces(
        { x: p.x, y: p.y, z },
        { dx: p.dx, dy: p.dy, dz },
        worldViewport,
        p.shadowDropZ,
        8.5
      );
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
      if (c.label) {
        nMap[c.id] = c.label;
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

    return { anchorMap: aMap, volumeGeomMap: gMap, displayNameMap: nMap };
  }, [blueprint.anchors, blueprint.platforms, blueprint.cubes, worldViewport]);

  const sortedVolumes = useMemo(() => {
    type VolumeEntry =
      | {
          kind: "platform";
          item: BlueprintPlatform;
          x: number;
          y: number;
          z: number;
          dx: number;
          dy: number;
          dz: number;
        }
      | {
          kind: "cube";
          item: BlueprintCube;
          x: number;
          y: number;
          z: number;
          dx: number;
          dy: number;
          dz: number;
        };

    const list: VolumeEntry[] = [];
    for (const p of blueprint.platforms ?? []) {
      list.push({
        kind: "platform",
        item: p,
        x: p.x,
        y: p.y,
        z: p.z ?? 0,
        dx: p.dx,
        dy: p.dy,
        dz: p.dz ?? 0.3,
      });
    }
    for (const c of blueprint.cubes ?? []) {
      list.push({
        kind: "cube",
        item: c,
        x: c.x,
        y: c.y,
        z: c.z ?? 0,
        dx: c.dx ?? 1.7,
        dy: c.dy ?? 1.7,
        dz: c.dz ?? 1.38,
      });
    }
    return sortIsoVolumes(list);
  }, [blueprint.platforms, blueprint.cubes]);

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

      if (typeof from === "string") {
        const srcVol = volumeGeomMap.get(from);
        if (srcVol?.clipArrows) {
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (dist > 34) {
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

      if (typeof to === "string") {
        const dstVol = volumeGeomMap.get(to);
        const last = pts.length - 1;
        if (dstVol?.clipArrows) {
          const dist = Math.hypot(
            pts[last].x - pts[last - 1].x,
            pts[last].y - pts[last - 1].y
          );
          if (dist > 34) {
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

  const layout = useMemo(() => {
    const visibleCubeRects: Rect2D[] = [];
    const pinObstacleRects: Rect2D[] = [];

    for (const c of blueprint.cubes ?? []) {
      if (activeHistory.has(c.id)) {
        const geom = volumeGeomMap.get(c.id);
        if (geom) {
          visibleCubeRects.push(geom.faces.bbox);
          pinObstacleRects.push({
            ...geom.faces.bbox,
            minY: geom.faces.bbox.minY - (c.badge ? 16 : 0),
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
            pinObstacleRects.push(geom.faces.bbox);
          } else if (p.label) {
            const cx = (geom.faces.bbox.minX + geom.faces.bbox.maxX) / 2;
            pinObstacleRects.push({
              minX: cx - 95,
              maxX: cx + 95,
              minY: geom.faces.bbox.maxY,
              maxY: geom.faces.bbox.maxY + 32,
            });
          }
        }
      }
    }

    // 2. Fils de liaison propres (aucune bulle texte flottante sur la flèche : déplacée dans la légende en dessous)
    const resolvedLinks = (blueprint.links ?? []).map((lnk) => {
      const visible = activeHistory.has(lnk.id);
      let pts = clipPolylineEndpoints(lnk.from, lnk.to, lnk.via);
      let curved = false;

      if (!lnk.via && pts.length === 2) {
        const rawDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (rawDist < 54) {
          const resolve3D = (pt: string | IsoPoint3D): IsoPoint3D =>
            typeof pt === "string"
              ? anchorMap[pt] ?? { x: 0, y: 0, z: 0.5 }
              : pt;
          const rawP0 = projectIso(resolve3D(lnk.from), worldViewport);
          const rawP1 = projectIso(resolve3D(lnk.to), worldViewport);
          const srcPoly =
            typeof lnk.from === "string"
              ? volumeGeomMap.get(lnk.from)?.faces.outlinePoints
              : undefined;
          const dstPoly =
            typeof lnk.to === "string"
              ? volumeGeomMap.get(lnk.to)?.faces.outlinePoints
              : undefined;
          const arc = buildExternalArcWaypoints(
            rawP0,
            rawP1,
            srcPoly,
            dstPoly,
            visibleCubeRects
          );
          pts = arc.controlPoints3;
          curved = true;
        }
      }

      return { lnk, pts, curved, visible };
    });

    const visibleSegments: Array<{ a: Point2D; b: Point2D }> = [];
    for (const rl of resolvedLinks) {
      if (!rl.visible) continue;
      for (let i = 0; i < rl.pts.length - 1; i++) {
        visibleSegments.push({ a: rl.pts[i], b: rl.pts[i + 1] });
      }
    }

    // 3. Trajet du fil coloré du paquet actif
    let packetPts: Point2D[] | null = null;
    if (step.packet) {
      const via =
        blueprint.packetRoutes?.[`${step.packet.from}->${step.packet.to}`];
      let pts = clipPolylineEndpoints(step.packet.from, step.packet.to, via);

      if (!via && pts.length === 2) {
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (dist < 68) {
          const resolve3D = (pt: string | IsoPoint3D): IsoPoint3D =>
            typeof pt === "string"
              ? anchorMap[pt] ?? { x: 0, y: 0, z: 0.5 }
              : pt;
          const rawP0 = projectIso(resolve3D(step.packet.from), worldViewport);
          const rawP1 = projectIso(resolve3D(step.packet.to), worldViewport);
          const srcPoly = volumeGeomMap.get(step.packet.from)?.faces.outlinePoints;
          const dstPoly = volumeGeomMap.get(step.packet.to)?.faces.outlinePoints;
          const arc = buildExternalArcWaypoints(
            rawP0,
            rawP1,
            srcPoly,
            dstPoly,
            visibleCubeRects
          );
          pts = arc.curvePoints;
        }
      }

      packetPts = pts;
      for (let i = 0; i < pts.length - 1; i++) {
        visibleSegments.push({ a: pts[i], b: pts[i + 1] });
      }
    }

    // 4. Pastilles numérotées compactes (①, ②, ③...) proches du composant visé -> zéro chevauchement !
    const occupiedPinRects: Rect2D[] = [];
    let visibleCounter = 0;

    const resolvedLabels = (blueprint.labels ?? []).map((lbl) => {
      const target2D = lbl.connectorTo
        ? projectIso(lbl.connectorTo, worldViewport)
        : projectIso({ x: lbl.x, y: lbl.y, z: lbl.z ?? 0 }, worldViewport);

      const isVisible = lbl.ephemeral
        ? currentActive.has(lbl.id)
        : activeHistory.has(lbl.id);

      if (!isVisible) {
        return {
          lbl,
          pinNumber: undefined as number | undefined,
          pos: target2D,
          target: target2D,
          visible: false,
          rect: null as Rect2D | null,
        };
      }

      visibleCounter += 1;
      const pinNumber = visibleCounter;
      const { width: w, height: h } = getIsoLabelDimensions(
        lbl.text,
        lbl.prefix,
        pinNumber
      );

      // Direction privilégiée issue du côté souhaité par gutterLabel
      const ox = lbl.offsetX ?? 0;
      const oy = lbl.offsetY ?? 0;
      const dirLen = Math.hypot(ox, oy);
      const prefDir =
        dirLen > 1
          ? { x: ox / dirLen, y: oy / dirLen }
          : { x: -1, y: 0 };

      const desired: Point2D = {
        x: target2D.x + prefDir.x * 32,
        y: target2D.y + prefDir.y * 26,
      };

      const makeRect = (c: Point2D): Rect2D => ({
        minX: c.x - w / 2,
        maxX: c.x + w / 2,
        minY: c.y - h / 2,
        maxY: c.y + h / 2,
      });

      const scorePos = (c: Point2D): number => {
        const r = makeRect(c);
        let penalty = Math.hypot(c.x - desired.x, c.y - desired.y) * 0.45;

        for (const cr of pinObstacleRects) {
          if (rectsOverlap(r, cr, 6)) penalty += 12000;
        }
        for (const pr of occupiedPinRects) {
          if (rectsOverlap(r, pr, 8)) penalty += 15000;
        }
        for (const seg of visibleSegments) {
          if (rectOverlapsSegment(r, seg.a, seg.b, 8)) penalty += 9500;
          if (segmentsProperlyIntersect(c, target2D, seg.a, seg.b)) {
            penalty += 2200;
          }
        }
        return penalty;
      };

      let bestPos = desired;
      let bestScore = scorePos(desired);

      if (bestScore >= 1000) {
        for (const radius of PIN_RADII) {
          for (const deg of PIN_ANGLES_DEG) {
            const rad = (deg * Math.PI) / 180;
            const cand: Point2D = {
              x: target2D.x + Math.cos(rad) * radius,
              y: target2D.y + Math.sin(rad) * radius,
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
      occupiedPinRects.push(finalRect);

      return {
        lbl,
        pinNumber,
        pos: bestPos,
        target: target2D,
        visible: true,
        rect: finalRect,
      };
    });

    // 5. Boîte englobante serrée sur les volumes 3D + fils + petites pastilles -> cubes BEAUCOUP plus grands !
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
        maxY: g.faces.bbox.maxY + (p.label ? 30 : 0),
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
        minY: g.faces.bbox.minY - (c.badge ? 20 : 0),
      };
      mergeRect(fullRect, box);
      if (activeHistory.has(c.id)) {
        mergeRect(visRect, box);
      }
    }

    for (const rl of resolvedLinks) {
      for (const pt of rl.pts) {
        mergePoint(fullRect, pt, 10);
        if (rl.visible) mergePoint(visRect, pt, 10);
      }
    }

    if (packetPts) {
      for (const pt of packetPts) {
        mergePoint(visRect, pt, 16);
      }
    }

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
    anchorMap,
    clipPolylineEndpoints,
    worldViewport,
    step.packet,
  ]);

  const activePacket = step.packet;
  const resolvePoint3D = (pt: string | IsoPoint3D): IsoPoint3D =>
    typeof pt === "string" ? anchorMap[pt] ?? { x: 0, y: 0, z: 0.5 } : pt;

  const flowSourceLabel = activePacket
    ? displayNameMap[activePacket.from] ?? activePacket.from
    : null;
  const flowTargetLabel = activePacket
    ? displayNameMap[activePacket.to] ?? activePacket.to
    : null;

  const visibleLegendPins = layout.resolvedLabels.filter(
    (item) => item.visible && item.pinNumber !== undefined
  );
  const activeLabeledLinks = layout.resolvedLinks.filter(
    (rl) =>
      rl.visible &&
      rl.lnk.label &&
      currentActive.has(rl.lnk.id)
  );

  const hasBottomLegend =
    Boolean(activePacket) ||
    visibleLegendPins.length > 0 ||
    activeLabeledLinks.length > 0;

  const bottomOverlay = hasBottomLegend ? (
    <div
      aria-label="Légende détaillée du schéma et des fils colorés"
      className="flex flex-col gap-2"
    >
      {/* 1. Légende du fil coloré actif + liens étiquetés */}
      {(activePacket || activeLabeledLinks.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {activePacket && flowSourceLabel && flowTargetLabel && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--border-strong)]/40 bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px]">
              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1"
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--iso-stroke)]"
                  style={{
                    backgroundColor:
                      PACKET_WIRE_COLOR[activePacket.tone ?? "request"],
                  }}
                />
                <span
                  className="inline-block h-1 w-5 rounded-full"
                  style={{
                    backgroundColor:
                      PACKET_WIRE_COLOR[activePacket.tone ?? "request"],
                  }}
                />
                <span
                  className="text-[10px]"
                  style={{
                    color: PACKET_WIRE_COLOR[activePacket.tone ?? "request"],
                  }}
                >
                  ▶
                </span>
              </span>
              <span className="font-bold text-[var(--fg)]">
                {flowSourceLabel}
              </span>
              <span className="text-[var(--fg-muted)]">→</span>
              <span className="font-bold text-[var(--fg)]">
                {flowTargetLabel}
              </span>
              <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-bold text-[var(--accent-fg)]">
                {activePacket.label}
              </span>
            </div>
          )}

          {activeLabeledLinks.map((rl) => (
            <span
              key={rl.lnk.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 font-mono text-[10.5px] text-[var(--fg)]"
            >
              <span className="text-[var(--fg-muted)]">
                {rl.lnk.dashed ? "╌╌▶" : "━━▶"}
              </span>
              <span className="font-semibold">{rl.lnk.label}</span>
            </span>
          ))}
        </div>
      )}

      {/* 2. Légende numérotée ① ② ③ correspondant aux pastilles sur les composants */}
      {visibleLegendPins.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {visibleLegendPins.map(({ lbl, pinNumber }) => {
            const isActivePin = currentActive.has(lbl.id);
            const pinBg =
              lbl.tone && lbl.tone !== "default"
                ? TONE_VARS[lbl.tone].top
                : "var(--iso-hw-top)";
            return (
              <div
                key={lbl.id}
                className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-opacity ${
                  isActivePin
                    ? "border-[var(--border-strong)]/50 bg-[var(--bg)] text-[var(--fg)]"
                    : "border-[var(--border)] bg-[var(--bg)]/50 text-[var(--fg-muted)] opacity-75"
                }`}
              >
                <span
                  className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--iso-stroke)] text-[10px] font-extrabold text-[var(--iso-on-cube)]"
                  style={{ backgroundColor: pinBg }}
                >
                  {pinNumber}
                </span>
                <span className="leading-snug">
                  {lbl.prefix ? (
                    <strong className="font-bold text-[var(--fg)] mr-1.5">
                      {lbl.prefix} :
                    </strong>
                  ) : null}
                  <span>{lbl.text}</span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  ) : null;

  return (
    <IsoCanvas
      width={canvasW}
      height={canvasH}
      scale={worldViewport.scale}
      originX={worldViewport.originX}
      originY={worldViewport.originY}
      cameraRect={layout.cameraRect}
      minViewWidth={Math.round(canvasW * 0.36)}
      paddingX={44}
      paddingY={32}
      title={blueprint.title}
      description={blueprint.description}
      legend={blueprint.legend}
      topOverlay={topOverlay}
      topActions={topActions}
      bottomOverlay={bottomOverlay}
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

      {/* 2. Liens épurés (fils sans texte flottant gênant) */}
      {layout.resolvedLinks.map(({ lnk, pts, curved }) => (
        <IsoLink
          key={lnk.id}
          from={resolvePoint3D(lnk.from)}
          to={resolvePoint3D(lnk.to)}
          via={lnk.via}
          screenPoints={pts}
          hideInlineLabel
          curved={curved}
          dashed={lnk.dashed}
          bidirectional={lnk.bidirectional}
          arrowEnd={lnk.arrowEnd}
          label={lnk.label}
          state={stateOf(lnk.id)}
        />
      ))}

      {/* 3. Dessin SVG spécifique éventuel */}
      {blueprint.extraSvg
        ? blueprint.extraSvg({ step, stepIndex, stateOf })
        : null}

      {/* 4. Pastilles numérotées compactes ① ② ③ (texte complet en légende dessous) */}
      {layout.resolvedLabels.map(({ lbl, pinNumber, pos, target }) => (
        <IsoLabel
          key={lbl.id}
          x={lbl.x}
          y={lbl.y}
          z={lbl.z}
          offsetX={lbl.offsetX}
          offsetY={lbl.offsetY}
          screenPos={pos}
          screenTarget={target}
          pinNumber={pinNumber}
          text={lbl.text}
          prefix={lbl.prefix}
          tone={lbl.tone}
          connectorTo={lbl.connectorTo}
          ephemeral={lbl.ephemeral}
          state={stateOf(lbl.id)}
        />
      ))}

      {/* 5. Fil coloré du paquet animé (sans bulle texte sur les cubes) */}
      {activePacket && layout.packetPts && (
        <Packet
          from={resolvePoint3D(activePacket.from)}
          to={resolvePoint3D(activePacket.to)}
          screenWaypoints={layout.packetPts}
          showInlineLabel={false}
          label={activePacket.label}
          tone={activePacket.tone ?? "request"}
          shape={activePacket.shape ?? "dot"}
        />
      )}
    </IsoCanvas>
  );
});
