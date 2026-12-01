"use client";

import React from "react";
import { IsoCanvas, IsoCube, IsoPlatform, Link as IsoLink } from "@/components/iso";
import type { PartSlug } from "@/content/types";
import type { IsoBounds3D, IsoTone } from "@/lib/iso";

const PART_BOUNDS: IsoBounds3D = {
  minX: -1.8,
  maxX: 1.9,
  minY: -1.8,
  maxY: 1.9,
  minZ: 0,
  maxZ: 2.3,
};

export const PartMiniIso = React.memo(function PartMiniIso({
  partSlug,
}: {
  partSlug: PartSlug;
}) {
  return (
    <IsoCanvas
      width={176}
      height={120}
      bounds={PART_BOUNDS}
      paddingX={14}
      paddingY={10}
      maxScale={22}
      gridStep={1.5}
      title={`Illustration ${partSlug}`}
      className="w-40 sm:w-44 shrink-0"
    >
      {partSlug === "virtualisation" && (
        <>
          <IsoPlatform x={-1.5} y={-1.5} z={0} dx={3.0} dy={3.0} dz={0.28} tone="hardware" />
          <IsoPlatform x={-1.3} y={-1.3} z={0.3} dx={2.6} dy={2.6} dz={0.26} tone="hypervisor" />
          <IsoCube x={-1.1} y={-1.05} z={0.58} dx={1.0} dy={1.0} dz={0.95} tone="vm" icon="none" elevateOnActive={false} />
          <IsoCube x={0.15} y={-1.05} z={0.58} dx={1.0} dy={1.0} dz={0.95} tone="vm" icon="none" elevateOnActive={false} />
          <IsoCube x={-0.45} y={0.2} z={0.58} dx={1.05} dy={1.0} dz={0.9} tone="container" icon="none" elevateOnActive={false} />
        </>
      )}

      {partSlug === "reseau-osi" && (
        <>
          {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
            const tones: IsoTone[] = [
              "hardware",
              "network",
              "vm",
              "ok",
              "hypervisor",
              "packet",
              "container",
            ];
            return (
              <IsoPlatform
                key={idx}
                x={-1.15}
                y={-1.15}
                z={idx * 0.28}
                dx={2.3}
                dy={2.3}
                dz={0.22}
                tone={tones[idx]}
              />
            );
          })}
        </>
      )}

      {partSlug === "reseau-virtuel" && (
        <>
          <IsoPlatform x={-1.6} y={-1.5} z={0} dx={3.2} dy={3.0} dz={0.24} tone="hardware" dashed />
          <IsoCube x={-1.35} y={0.15} z={0.26} dx={1.05} dy={1.05} dz={0.95} tone="container" icon="none" elevateOnActive={false} />
          <IsoCube x={0.35} y={-1.25} z={0.26} dx={1.1} dy={1.1} dz={1.1} tone="network" icon="none" elevateOnActive={false} />
          <IsoLink
            from={{ x: -0.3, y: 0.65, z: 0.8 }}
            to={{ x: 0.35, y: -0.65, z: 0.85 }}
            dashed
          />
        </>
      )}

      {partSlug === "cloud" && (
        <>
          <IsoPlatform x={-1.6} y={-1.6} z={0} dx={3.2} dy={3.2} dz={0.22} tone="vm" dashed />
          <IsoCube x={-1.3} y={-1.3} z={0.24} dx={1.0} dy={1.0} dz={1.15} tone="vm" icon="none" elevateOnActive={false} />
          <IsoCube x={0.25} y={-1.3} z={0.24} dx={1.0} dy={1.0} dz={1.15} tone="vm" icon="none" elevateOnActive={false} />
          <IsoCube x={-0.5} y={0.25} z={0.24} dx={1.15} dy={1.05} dz={0.95} tone="ok" icon="none" elevateOnActive={false} />
        </>
      )}
    </IsoCanvas>
  );
});

const LESSON_THUMB_BOUNDS: IsoBounds3D = {
  minX: -0.8,
  maxX: 0.8,
  minY: -0.8,
  maxY: 0.8,
  minZ: 0,
  maxZ: 1.35,
};

export const LessonMiniIso = React.memo(function LessonMiniIso({
  tone,
  layers = 2,
}: {
  tone: IsoTone;
  layers?: 1 | 2 | 3;
}) {
  return (
    <IsoCanvas
      width={62}
      height={52}
      bounds={LESSON_THUMB_BOUNDS}
      paddingX={6}
      paddingY={5}
      maxScale={19}
      gridStep={2}
      title="Miniature isométrique de la leçon"
      className="w-[62px] shrink-0 bg-[var(--bg)]/60"
    >
      <IsoPlatform x={-0.72} y={-0.72} z={0} dx={1.44} dy={1.44} dz={0.22} tone="hardware" />
      {layers >= 2 && (
        <IsoPlatform
          x={-0.62}
          y={-0.62}
          z={0.24}
          dx={1.24}
          dy={1.24}
          dz={0.2}
          tone={layers === 3 ? "hypervisor" : tone}
        />
      )}
      <IsoCube
        x={-0.48}
        y={-0.48}
        z={layers >= 2 ? 0.46 : 0.24}
        dx={0.96}
        dy={0.96}
        dz={0.78}
        tone={tone}
        elevateOnActive={false}
      />
    </IsoCanvas>
  );
});

