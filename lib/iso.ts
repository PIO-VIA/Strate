export const COS_30 = Math.cos(Math.PI / 6); // ~0.8660254
export const SIN_30 = Math.sin(Math.PI / 6); // 0.5
export const DEFAULT_ISO_SCALE = 36;

export type IsoPoint3D = {
  x: number;
  y: number;
  z?: number;
};

export type IsoSize3D = {
  dx: number;
  dy: number;
  dz: number;
};

export type Point2D = {
  x: number;
  y: number;
};

export type Rect2D = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export type IsoViewport = {
  scale?: number;
  originX?: number;
  originY?: number;
};

export type IsoBounds3D = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ?: number;
  maxZ?: number;
};

export type FitIsoOptions = {
  paddingX?: number;
  paddingY?: number;
  maxScale?: number;
};

export type IsoTone =
  | "hardware"
  | "hypervisor"
  | "vm"
  | "container"
  | "network"
  | "packet"
  | "ok";

export type ElementState = "hidden" | "attenuated" | "active";

export const TONE_VARS: Record<
  IsoTone,
  { top: string; left: string; right: string }
> = {
  hardware: {
    top: "var(--iso-hw-top)",
    left: "var(--iso-hw-left)",
    right: "var(--iso-hw-right)",
  },
  hypervisor: {
    top: "var(--iso-hv-top)",
    left: "var(--iso-hv-left)",
    right: "var(--iso-hv-right)",
  },
  vm: {
    top: "var(--iso-vm-top)",
    left: "var(--iso-vm-left)",
    right: "var(--iso-vm-right)",
  },
  container: {
    top: "var(--iso-ct-top)",
    left: "var(--iso-ct-left)",
    right: "var(--iso-ct-right)",
  },
  network: {
    top: "var(--iso-net-top)",
    left: "var(--iso-net-left)",
    right: "var(--iso-net-right)",
  },
  packet: {
    top: "var(--iso-pkt-top)",
    left: "var(--iso-pkt-left)",
    right: "var(--iso-pkt-right)",
  },
  ok: {
    top: "var(--iso-ok-top)",
    left: "var(--iso-ok-left)",
    right: "var(--iso-ok-right)",
  },
};

/**
 * Projection isométrique à 30° :
 * x' = originX + (x - y) * cos(30°) * s
 * y' = originY + (x + y) * sin(30°) * s - z * s
 */
export function projectIso(
  point: IsoPoint3D,
  viewport: IsoViewport = {}
): Point2D {
  const s = viewport.scale ?? DEFAULT_ISO_SCALE;
  const ox = viewport.originX ?? 0;
  const oy = viewport.originY ?? 0;
  const z = point.z ?? 0;

  return {
    x: ox + (point.x - point.y) * COS_30 * s,
    y: oy + (point.x + point.y) * SIN_30 * s - z * s,
  };
}

export function pointsToSvg(points: ReadonlyArray<Point2D>): string {
  return points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
}

/**
 * Génère un chemin SVG fermé aux sommets adoucis par courbes quadratiques,
 * en bornant automatiquement le rayon à 36 % du plus court côté adjacent.
 */
export function roundedPolygonPath(
  pts: ReadonlyArray<Point2D>,
  radius: number
): string {
  const n = pts.length;
  if (n < 3) return "";

  const cmds: string[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const len1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 0.5 || len2 < 0.5) {
      cmds.push(
        `${i === 0 ? "M" : "L"} ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`
      );
      continue;
    }

    const r = Math.min(radius, len1 * 0.36, len2 * 0.36);
    const pAx = curr.x - (v1x / len1) * r;
    const pAy = curr.y - (v1y / len1) * r;
    const pBx = curr.x + (v2x / len2) * r;
    const pBy = curr.y + (v2y / len2) * r;

    cmds.push(
      `${i === 0 ? "M" : "L"} ${pAx.toFixed(2)} ${pAy.toFixed(2)} Q ${curr.x.toFixed(
        2
      )} ${curr.y.toFixed(2)} ${pBx.toFixed(2)} ${pBy.toFixed(2)}`
    );
  }
  cmds.push("Z");
  return cmds.join(" ");
}

/**
 * Calcule l'origine (originX, originY) centrant exactement une boîte englobante 3D
 * au milieu du canevas (width / 2, height / 2) pour une échelle `scale` donnée.
 */
export function centerIsoBoundsAtScale(
  bounds: IsoBounds3D,
  width: number,
  height: number,
  scale: number
): { originX: number; originY: number } {
  const minZ = bounds.minZ ?? 0;
  const maxZ = bounds.maxZ ?? 0;

  const uMin = (bounds.minX - bounds.maxY) * COS_30;
  const uMax = (bounds.maxX - bounds.minY) * COS_30;
  const vMin = (bounds.minX + bounds.minY) * SIN_30 - maxZ;
  const vMax = (bounds.maxX + bounds.maxY) * SIN_30 - minZ;

  return {
    originX: width / 2 - ((uMin + uMax) / 2) * scale,
    originY: height / 2 - ((vMin + vMax) / 2) * scale,
  };
}

/**
 * Calcule automatiquement l'échelle optimale et l'origine centrée (originX, originY)
 * pour qu'une boîte 3D occupe harmonieusement le milieu du canevas SVG.
 */
export function fitIsoBounds(
  bounds: IsoBounds3D,
  width: number,
  height: number,
  options: FitIsoOptions = {}
): Required<IsoViewport> {
  const paddingX = options.paddingX ?? 48;
  const paddingY = options.paddingY ?? 34;
  const maxScale = options.maxScale ?? 52;
  const minZ = bounds.minZ ?? 0;
  const maxZ = bounds.maxZ ?? 0;

  const uSpan = Math.max(
    0.001,
    (bounds.maxX - bounds.minX + (bounds.maxY - bounds.minY)) * COS_30
  );
  const vSpan = Math.max(
    0.001,
    (bounds.maxX - bounds.minX + (bounds.maxY - bounds.minY)) * SIN_30 +
      (maxZ - minZ)
  );

  const availW = Math.max(32, width - 2 * paddingX);
  const availH = Math.max(32, height - 2 * paddingY);
  const scale = Math.min(maxScale, availW / uSpan, availH / vSpan);

  const { originX, originY } = centerIsoBoundsAtScale(
    bounds,
    width,
    height,
    scale
  );

  return { scale, originX, originY };
}

export type CuboidGeometry = {
  top: string;
  left: string;
  right: string;
  outline: string;
  outlinePoints: Point2D[];
  roundedOutline: string;
  roundedShadow: string;
  bevelTopRidge: string;
  shadow: string;
  bbox: Rect2D;
  centerTop: Point2D;
  frontTop: Point2D;
  frontBottom: Point2D;
};

/**
 * Calcule les 3 faces visibles (dessus, gauche, droite), la silhouette externe arrondie,
 * le biseau lumineux interne et l'ombre au sol d'un parallélépipède.
 */
export function getCuboidFaces(
  pos: IsoPoint3D,
  size: IsoSize3D,
  viewport: IsoViewport = {},
  shadowDropZ?: number,
  cornerRadius = 11
): CuboidGeometry {
  const x = pos.x;
  const y = pos.y;
  const z = pos.z ?? 0;
  const { dx, dy, dz } = size;

  // Sommets supérieurs (z + dz)
  const p001 = projectIso({ x, y, z: z + dz }, viewport); // arrière-haut
  const p101 = projectIso({ x: x + dx, y, z: z + dz }, viewport); // droite-haut
  const p111 = projectIso({ x: x + dx, y: y + dy, z: z + dz }, viewport); // avant-haut
  const p011 = projectIso({ x, y: y + dy, z: z + dz }, viewport); // gauche-haut

  // Sommets inférieurs visibles (z)
  const p100 = projectIso({ x: x + dx, y, z }, viewport); // droite-bas
  const p110 = projectIso({ x: x + dx, y: y + dy, z }, viewport); // avant-bas
  const p010 = projectIso({ x, y: y + dy, z }, viewport); // gauche-bas

  const outlinePoints = [p001, p101, p100, p110, p010, p011];

  // Ombre portée sur le plan de pose
  const sz = shadowDropZ ?? z;
  const shadowOffset = 0.11;
  const s00 = projectIso(
    { x: x + shadowOffset, y: y + shadowOffset, z: sz },
    viewport
  );
  const s10 = projectIso(
    { x: x + dx + shadowOffset, y: y + shadowOffset, z: sz },
    viewport
  );
  const s11 = projectIso(
    { x: x + dx + shadowOffset, y: y + dy + shadowOffset, z: sz },
    viewport
  );
  const s01 = projectIso(
    { x: x + shadowOffset, y: y + dy + shadowOffset, z: sz },
    viewport
  );
  const shadowPts = [s00, s10, s11, s01];

  const centerTop = projectIso(
    { x: x + dx / 2, y: y + dy / 2, z: z + dz },
    viewport
  );

  const bbox: Rect2D = {
    minX: p011.x,
    maxX: p101.x,
    minY: p001.y,
    maxY: p110.y,
  };

  return {
    top: pointsToSvg([p001, p101, p111, p011]),
    left: pointsToSvg([p011, p111, p110, p010]),
    right: pointsToSvg([p111, p101, p100, p110]),
    outline: pointsToSvg(outlinePoints),
    outlinePoints,
    roundedOutline: roundedPolygonPath(outlinePoints, cornerRadius),
    roundedShadow: roundedPolygonPath(shadowPts, cornerRadius * 0.8),
    bevelTopRidge: `M ${p011.x.toFixed(2)} ${p011.y.toFixed(
      2
    )} L ${p111.x.toFixed(2)} ${p111.y.toFixed(2)} L ${p101.x.toFixed(
      2
    )} ${p101.y.toFixed(2)}`,
    shadow: pointsToSvg(shadowPts),
    bbox,
    centerTop,
    frontTop: p111,
    frontBottom: p110,
  };
}

/**
 * Intersection du segment [inside -> toward] avec le contour d'un polygone,
 * suivie d'un léger retrait externe `gapPx` pour arrêter proprement les flèches
 * juste devant la bordure extérieure du cube.
 */
export function clipRayExitPolygon(
  inside: Point2D,
  toward: Point2D,
  poly: ReadonlyArray<Point2D>,
  gapPx = 6
): Point2D | null {
  const rx = toward.x - inside.x;
  const ry = toward.y - inside.y;
  const totalLen = Math.hypot(rx, ry);
  if (totalLen < 1) return null;

  let bestT: number | null = null;
  const n = poly.length;

  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const sx = b.x - a.x;
    const sy = b.y - a.y;

    const denom = rx * sy - ry * sx;
    if (Math.abs(denom) < 1e-6) continue;

    const qpx = a.x - inside.x;
    const qpy = a.y - inside.y;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * ry - qpy * rx) / denom;

    if (t >= 0 && t <= 1 && u >= -1e-4 && u <= 1 + 1e-4) {
      if (bestT === null || t > bestT) {
        bestT = t;
      }
    }
  }

  if (bestT === null) return null;

  const advance = Math.min(totalLen * 0.82, bestT * totalLen + gapPx);
  return {
    x: inside.x + (rx / totalLen) * advance,
    y: inside.y + (ry / totalLen) * advance,
  };
}

export function rectsOverlap(a: Rect2D, b: Rect2D, margin = 0): boolean {
  return (
    a.minX - margin < b.maxX &&
    a.maxX + margin > b.minX &&
    a.minY - margin < b.maxY &&
    a.maxY + margin > b.minY
  );
}

export function pointToSegmentDist(p: Point2D, a: Point2D, b: Point2D): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

export function segmentsProperlyIntersect(
  p1: Point2D,
  p2: Point2D,
  q1: Point2D,
  q2: Point2D
): boolean {
  const ccw = (a: Point2D, b: Point2D, c: Point2D) =>
    (c.y - a.y) * (b.x - a.x) > (b.y - a.y) * (c.x - a.x);
  return (
    ccw(p1, q1, q2) !== ccw(p2, q1, q2) && ccw(p1, p2, q1) !== ccw(p1, p2, q2)
  );
}

export function rectOverlapsSegment(
  rect: Rect2D,
  a: Point2D,
  b: Point2D,
  margin = 6
): boolean {
  const r: Rect2D = {
    minX: rect.minX - margin,
    maxX: rect.maxX + margin,
    minY: rect.minY - margin,
    maxY: rect.maxY + margin,
  };
  if (
    (a.x >= r.minX && a.x <= r.maxX && a.y >= r.minY && a.y <= r.maxY) ||
    (b.x >= r.minX && b.x <= r.maxX && b.y >= r.minY && b.y <= r.maxY)
  ) {
    return true;
  }
  const c1 = { x: r.minX, y: r.minY };
  const c2 = { x: r.maxX, y: r.minY };
  const c3 = { x: r.maxX, y: r.maxY };
  const c4 = { x: r.minX, y: r.maxY };
  return (
    segmentsProperlyIntersect(a, b, c1, c2) ||
    segmentsProperlyIntersect(a, b, c2, c3) ||
    segmentsProperlyIntersect(a, b, c3, c4) ||
    segmentsProperlyIntersect(a, b, c4, c1)
  );
}

/**
 * Clé de tri du peintre (arrière -> avant, bas -> haut).
 */
export function isoDepthKey(pos: IsoPoint3D, size?: Partial<IsoSize3D>): number {
  const cx = pos.x + (size?.dx ?? 0) / 2;
  const cy = pos.y + (size?.dy ?? 0) / 2;
  const cz = (pos.z ?? 0) + (size?.dz ?? 0) / 2;
  return (cx + cy) * 100 + cz;
}

export type IsoSortableBox = {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
};

/**
 * Tri topologique du peintre isométrique exact pour boîtes 3D alignées sur les axes :
 * garantit qu'aucune dalle inférieure (zMax <= zMin) ou bloc arrière ne soit dessiné
 * par-dessus un volume posé au-dessus ou devant lui.
 */
export function sortIsoVolumes<T extends IsoSortableBox>(items: ReadonlyArray<T>): T[] {
  const n = items.length;
  if (n <= 1) return [...items];

  const eps = 0.03;
  const boxes = items.map((item, idx) => {
    const x0 = item.x;
    const x1 = item.x + item.dx;
    const y0 = item.y;
    const y1 = item.y + item.dy;
    const z0 = item.z;
    const z1 = item.z + item.dz;
    return {
      idx,
      x0,
      x1,
      y0,
      y1,
      z0,
      z1,
      uMin: x0 - y1,
      uMax: x1 - y0,
      vMin: (x0 + y0) * 0.5 - z1,
      vMax: (x1 + y1) * 0.5 - z0,
      tie: (x0 + x1 + y0 + y1) * 50 + (z0 + z1) * 0.5,
    };
  });

  const adj: number[][] = Array.from({ length: n }, () => []);
  const inDegree = new Int32Array(n);

  for (let i = 0; i < n; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < n; j++) {
      const b = boxes[j];
      // Ne crée de contrainte d'ordre que si les projections 2D peuvent se recouvrir
      const overlaps2D =
        a.uMin < b.uMax - 0.01 &&
        b.uMin < a.uMax - 0.01 &&
        a.vMin < b.vMax - 0.01 &&
        b.vMin < a.vMax - 0.01;
      if (!overlaps2D) continue;

      if (a.z1 <= b.z0 + eps) {
        adj[i].push(j);
        inDegree[j]++;
      } else if (b.z1 <= a.z0 + eps) {
        adj[j].push(i);
        inDegree[i]++;
      } else if (a.x1 <= b.x0 + eps) {
        adj[i].push(j);
        inDegree[j]++;
      } else if (b.x1 <= a.x0 + eps) {
        adj[j].push(i);
        inDegree[i]++;
      } else if (a.y1 <= b.y0 + eps) {
        adj[i].push(j);
        inDegree[j]++;
      } else if (b.y1 <= a.y0 + eps) {
        adj[j].push(i);
        inDegree[i]++;
      }
    }
  }

  // Tri de Kahn avec départage par profondeur isométrique
  const ready: number[] = [];
  for (let i = 0; i < n; i++) {
    if (inDegree[i] === 0) ready.push(i);
  }
  const result: T[] = [];
  const used = new Uint8Array(n);

  while (ready.length > 0) {
    ready.sort((ia, ib) => boxes[ia].tie - boxes[ib].tie);
    const curr = ready.shift()!;
    used[curr] = 1;
    result.push(items[curr]);
    for (const next of adj[curr]) {
      inDegree[next]--;
      if (inDegree[next] === 0) {
        ready.push(next);
      }
    }
  }

  // Sécurité si jamais des boîtes s'entrecroisaient physiquement
  if (result.length < n) {
    const remaining = boxes
      .filter((b) => !used[b.idx])
      .sort((a, b) => a.tie - b.tie);
    for (const b of remaining) {
      result.push(items[b.idx]);
    }
  }

  return result;
}

/**
 * Calcule l'ensemble des ids ayant été activés au moins une fois jusqu'à `upToIndex` inclus.
 */
export function computeActiveHistory(
  steps: ReadonlyArray<{ active: ReadonlyArray<string> }>,
  upToIndex: number
): Set<string> {
  const seen = new Set<string>();
  const limit = Math.min(upToIndex, steps.length - 1);
  for (let i = 0; i <= limit; i++) {
    for (const id of steps[i].active) {
      seen.add(id);
    }
  }
  return seen;
}

/**
 * Règle de visibilité validée :
 * - jamais encore activé -> "hidden" (masqué)
 * - actif à l'étape courante -> "active" (100 % illuminé)
 * - activé dans une étape précédente mais pas dans l'étape courante -> "attenuated" (~35 %)
 */
export function resolveElementState(
  id: string,
  currentActive: ReadonlySet<string>,
  activeHistory: ReadonlySet<string>
): ElementState {
  if (currentActive.has(id)) {
    return "active";
  }
  if (activeHistory.has(id)) {
    return "attenuated";
  }
  return "hidden";
}
