"use client";

import React, { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Edges, Html, OrbitControls, RoundedBox } from "@react-three/drei";

type LayerProps = {
  exploded: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

function HypervisorStackMesh({ exploded, selectedId, onSelect }: LayerProps) {
  const gap = exploded ? 0.85 : 0.08;
  const hwY = -1.1;
  const hvY = hwY + 0.42 + gap;
  const vmY = hvY + 0.72 + gap;

  const vms = [
    {
      id: "vm-1",
      name: "VM-Web",
      detail: "2 vCPU · 4 Go · Linux",
      pos: [-1.25, vmY, -0.65] as [number, number, number],
      color: "#98c2ea",
    },
    {
      id: "vm-2",
      name: "VM-API",
      detail: "4 vCPU · 8 Go · Linux",
      pos: [1.15, vmY, -0.65] as [number, number, number],
      color: "#98c2ea",
    },
    {
      id: "vm-3",
      name: "VM-DB",
      detail: "4 vCPU · 16 Go · PostgreSQL",
      pos: [-0.05, vmY, 1.05] as [number, number, number],
      color: "#8fd0af",
    },
  ];

  return (
    <group>
      {/* 1. Serveur physique Bare-Metal */}
      <group
        position={[0, hwY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect("hardware");
        }}
      >
        <RoundedBox args={[4.4, 0.42, 3.8]} radius={0.07} smoothness={3}>
          <meshStandardMaterial
            color={selectedId === "hardware" ? "#efe5d4" : "#d8cfc0"}
            roughness={0.65}
          />
          <Edges threshold={15} color="#23221e" />
        </RoundedBox>
        <Html position={[0, -0.35, 2.05]} center distanceFactor={9}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#23221e] bg-[#fffdf9] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#23221e] shadow-xs">
            ⚙ Matériel x86_64 · VT-x · 64 Go ECC
          </div>
        </Html>
      </group>

      {/* 2. Dalle Hyperviseur Type 1 (VMM) */}
      <group
        position={[0, hvY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect("hypervisor");
        }}
      >
        <RoundedBox args={[4.0, 0.34, 3.4]} radius={0.06} smoothness={3}>
          <meshStandardMaterial
            color={selectedId === "hypervisor" ? "#d5c4f7" : "#c3afea"}
            roughness={0.55}
          />
          <Edges threshold={15} color="#23221e" />
        </RoundedBox>
        <Html position={[2.25, 0.05, 0]} center distanceFactor={9}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#23221e] bg-[#e3d7f8] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#23221e] shadow-xs">
            Hyperviseur Type 1 (VMCS + EPT)
          </div>
        </Html>
      </group>

      {/* 3. Machines Virtuelles isolées */}
      {vms.map((vm) => {
        const isSel = selectedId === vm.id;
        return (
          <group
            key={vm.id}
            position={[vm.pos[0], vm.pos[1] + (isSel ? 0.18 : 0), vm.pos[2]]}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(vm.id);
            }}
          >
            <RoundedBox args={[1.35, 1.05, 1.25]} radius={0.08} smoothness={3}>
              <meshStandardMaterial
                color={isSel ? "#d6edb9" : vm.color}
                roughness={0.5}
              />
              <Edges threshold={15} color="#23221e" />
            </RoundedBox>
            <Html position={[0, 0.72, 0]} center distanceFactor={9}>
              <div className="pointer-events-none whitespace-nowrap rounded-md border border-[#23221e] bg-[#fffdf9] px-2 py-0.5 font-mono text-[10px] font-bold text-[#23221e] shadow-xs">
                {vm.name}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

const LAYER_DESCRIPTIONS: Record<string, { title: string; detail: string }> = {
  hardware: {
    title: "Serveur physique (CPU VT-x / AMD-V, RAM ECC, NIC)",
    detail:
      "Exécute réellement les instructions machines en mode VMX Root (hyperviseur) et VMX Non-Root (VM), avec traduction mémoire matérielle EPT/NPT.",
  },
  hypervisor: {
    title: "Hyperviseur Bare-Metal (KVM / ESXi / Xen)",
    detail:
      "Ordonnance les vCPU sur les cœurs physiques, maintient une structure VMCS par vCPU, isole strictement les espaces d'adressage HPA et multiplexe les E/S.",
  },
  "vm-1": {
    title: "VM-Web (OS invité isolé #1)",
    detail:
      "Possède son propre noyau Linux invité, ses tables de pages GVA→GPA et sa carte réseau virtuelle vNIC sans visibilité sur VM-API ni VM-DB.",
  },
  "vm-2": {
    title: "VM-API (OS invité isolé #2)",
    detail:
      "Exécute une pile logicielle indépendante : un kernel panic dans cette VM n'impacte ni l'hyperviseur ni les autres machines virtuelles.",
  },
  "vm-3": {
    title: "VM-DB (OS invité isolé #3)",
    detail:
      "Bénéficie de garanties mémoire (réservation RAM) et d'accès disque virtio-blk dédiés arbitrés par l'hyperviseur.",
  },
};

export default function HypervisorScene3D() {
  const [exploded, setExploded] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("hypervisor");

  const info = LAYER_DESCRIPTIONS[selectedId] ?? LAYER_DESCRIPTIONS.hypervisor;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            className={`btn-tactile rounded-lg px-3 py-1.5 font-bold cursor-pointer ${
              exploded
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "bg-[var(--bg-elevated)] text-[var(--fg)]"
            }`}
          >
            {exploded ? "▤ Vue assemblée" : "⧉ Vue éclatée des couches"}
          </button>
          <span className="text-[11px] text-[var(--fg-muted)]">
            Glissez pour orbiter à 360° · Cliquez sur un bloc pour l&apos;inspecter
          </span>
        </div>
      </div>

      <div className="h-[360px] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]">
        <Canvas
          orthographic
          camera={{ zoom: 58, position: [6, 5.5, 6], near: -50, far: 100 }}
          dpr={[1, 2]}
        >
          <ambientLight intensity={1.15} />
          <directionalLight position={[6, 10, 4]} intensity={1.1} />
          <directionalLight position={[-5, 4, -4]} intensity={0.35} />

          <gridHelper
            args={[10, 10, "#9e9484", "#dad0c0"]}
            position={[0, -1.32, 0]}
          />

          <HypervisorStackMesh
            exploded={exploded}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />

          <OrbitControls
            enablePan={false}
            minZoom={38}
            maxZoom={95}
            maxPolarAngle={Math.PI / 2.1}
          />
        </Canvas>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/80 p-3.5">
        <p className="font-mono text-xs font-bold text-[var(--fg)]">
          Inspection 3D : {info.title}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
          {info.detail}
        </p>
      </div>
    </div>
  );
}

