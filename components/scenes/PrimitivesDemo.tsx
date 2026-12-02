"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { IsoCanvas, IsoCube } from "@/components/iso";
import {
  gutterLabel,
  SceneRenderer,
  type SceneBlueprint,
} from "@/components/iso/SceneRenderer";
import { PduInspector } from "@/components/lesson/PduInspector";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import type { Step } from "@/content/types";
import type { IsoBounds3D, IsoTone } from "@/lib/iso";

const SWATCH_BOUNDS: IsoBounds3D = {
  minX: -0.7,
  maxX: 0.7,
  minY: -0.7,
  maxY: 0.7,
  minZ: 0,
  maxZ: 1.15,
};

const DEMO_BLUEPRINT: SceneBlueprint = {
  title: "Scène de démonstration des primitives isométriques (zoom adaptatif & biseaux)",
  description:
    "Banc d'essai illustrant les cubes arrondis à icône vectorielle, le zoom automatique sur les composants présents, les flèches arrêtées aux bordures et le placement anti-collision des tickets.",
  width: 840,
  height: 460,
  legend: [
    { label: "requête (dot)", tone: "request" },
    { label: "réponse (cube PDU)", tone: "response" },
    { label: "contrôle / L2", tone: "control" },
  ],
  platforms: [
    {
      id: "host-platform",
      x: -2.2,
      y: -1.1,
      z: 0,
      dx: 4.5,
      dy: 4.5,
      dz: 0.34,
      tone: "hardware",
    },
    {
      id: "hv-platform",
      x: -1.95,
      y: -0.85,
      z: 0.36,
      dx: 4.0,
      dy: 4.0,
      dz: 0.3,
      tone: "hypervisor",
      elevateOnActive: true,
    },
    {
      id: "vswitch-pad",
      x: -0.2,
      y: -4.4,
      z: 0,
      dx: 2.5,
      dy: 2.5,
      dz: 0.24,
      tone: "hardware",
      dashed: true,
    },
  ],
  cubes: [
    {
      id: "vm-app",
      x: -1.65,
      y: -0.55,
      z: 0.68,
      dx: 1.75,
      dy: 1.75,
      dz: 1.45,
      tone: "vm",
      label: "Serveur Web",
      sublabel: "VM · eth0",
      icon: "server",
      shadowDropZ: 0.66,
    },
    {
      id: "ct-api",
      x: -1.55,
      y: 1.45,
      z: 0.68,
      dx: 1.75,
      dy: 1.75,
      dz: 1.35,
      tone: "container",
      label: "Pod API",
      sublabel: "veth0 · netns",
      icon: "container",
      shadowDropZ: 0.66,
    },
    {
      id: "vswitch",
      x: 0.1,
      y: -4.1,
      z: 0.26,
      dx: 1.9,
      dy: 1.9,
      dz: 1.55,
      tone: "network",
      label: "DNS & vSwitch",
      sublabel: "br0 · L2/L3",
      icon: "globe",
      shadowDropZ: 0.24,
    },
  ],
  links: [
    {
      id: "link-vm-sw",
      from: "vm-app",
      to: "vswitch",
      bidirectional: true,
      label: "Trunk L2",
    },
    {
      id: "link-ct-sw",
      from: "ct-api",
      to: "vswitch",
      via: [
        { x: 1.45, y: 2.3, z: 1.25 },
        { x: 1.45, y: -1.4, z: 1.15 },
      ],
      dashed: true,
      label: "VXLAN :4789",
    },
  ],
  packetRoutes: {
    "vswitch->ct-api": [
      { x: 1.45, y: -1.4, z: 1.15 },
      { x: 1.45, y: 2.3, z: 1.25 },
    ],
  },
  labels: [
    gutterLabel({
      id: "host-label",
      target: { x: 2.3, y: 3.4, z: 0.16 },
      side: "bottom",
      distance: 34,
      prefix: "Hôte",
      text: "x86_64 · VT-x · 64 Go",
    }),
    gutterLabel({
      id: "hv-label",
      target: { x: 2.05, y: 0.4, z: 0.52 },
      side: "right",
      distance: 105,
      text: "Hyperviseur Type 1 (KVM)",
      tone: "hypervisor",
    }),
    gutterLabel({
      id: "vm-ip-label",
      target: { x: -1.65, y: 0.3, z: 1.45 },
      side: "left",
      distance: 102,
      offsetY: -18,
      text: "10.0.1.12/24",
      tone: "vm",
    }),
    gutterLabel({
      id: "ct-ip-label",
      target: { x: -1.55, y: 2.3, z: 1.35 },
      side: "left",
      distance: 102,
      offsetY: 18,
      text: "10.244.0.8/16",
      tone: "container",
    }),
    gutterLabel({
      id: "sw-label",
      target: { x: 1.05, y: -4.1, z: 1.81 },
      side: "top",
      distance: 36,
      text: "en cache · TTL 300 s",
      tone: "network",
    }),
  ],
};

const DEMO_STEPS: Step[] = [
  {
    id: "step-1",
    badge: "ZOOM SUR LE SOCLE",
    title: "1. Serveur physique nu (zoom rapproché)",
    description:
      "Lorsqu'un seul composant est présent à l'écran, la caméra vectorielle (viewBox) zoome automatiquement dessus pour le rendre grand et lisible, avec son ticket dégagé sous la pointe avant.",
    operations: [
      "Zoom rapproché automatique quand peu d'éléments sont visibles",
      "Dalle aux sommets arrondis et arête spéculaire claire",
      "Ticket placé hors de la surface supérieure",
    ],
    active: ["host-platform", "host-label"],
    metrics: [{ label: "Matériel", value: "x86_64 · 16 cœurs · VT-x" }],
  },
  {
    id: "step-2",
    badge: "HYPERVISEUR",
    title: "2. Insertion de la couche Hyperviseur",
    description:
      "La dalle Hyperviseur s'empile proprement sur le serveur. La caméra ajuste doucement son cadrage pour englober le nouveau ticket latéral droit sans masquer le plateau.",
    operations: [
      "Empilement vertical Z net et biseau lumineux interne",
      "Atténuation automatique du socle vu à l'étape 1",
      "Ticket latéral positionné sans collision",
    ],
    active: ["hv-platform", "hv-label"],
    metrics: [
      { label: "Mode CPU", value: "VMX Root (Ring -1)" },
      { label: "Mémoire", value: "EPT / NPT actif" },
    ],
  },
  {
    id: "step-3",
    badge: "CUBES ARRONDIS & ICÔNES",
    title: "3. Grands cubes VM & Conteneur avec pictogrammes",
    description:
      "Les volumes Serveur Web (VM) et Pod API (Conteneur) apparaissent avec leur contour extérieur arrondi, leur icône vectorielle sur la face supérieure et leur nom lisible sur la face avant.",
    operations: [
      "Cubes élargis à contour hexagonal arrondi et icône dédiée",
      "Titres gras sur la face frontale (sans trait noir médian gênant)",
      "Tickets d'adresses IP déportés dans le couloir gauche",
    ],
    active: ["vm-app", "ct-api", "vm-ip-label", "ct-ip-label"],
    metrics: [
      { label: "Serveur Web", value: "10.0.1.12 (VM)" },
      { label: "Pod API", value: "10.244.0.8 (netns)" },
    ],
  },
  {
    id: "step-4",
    badge: "FLÈCHES AUX BORDURES",
    title: "4. Dézoom fluide et flèches arrêtées aux bords des cubes",
    description:
      "À l'apparition du bloc distant, la caméra dézoome en douceur. Les flèches s'arrêtent exactement devant la bordure extérieure des cubes (jamais par-dessus leur texte) et les tickets laissent le couloir de communication libre.",
    operations: [
      "Dézoom fluide viewBox englobant le nouveau nœud réseau",
      "Découpe géométrique exacte des flèches aux bordures des cubes",
      " Solveur 2D évitant tout chevauchement entre tickets et flèches",
    ],
    active: [
      "vm-app",
      "vswitch-pad",
      "vswitch",
      "link-vm-sw",
      "link-ct-sw",
      "sw-label",
    ],
    packet: {
      from: "vm-app",
      to: "vswitch",
      label: "TCP SYN · seq=0 → :443",
      tone: "request",
      shape: "dot",
    },
    headers: [
      {
        layer: 2,
        name: "Ethernet II",
        state: "active",
        fields: ["Dst: aa:bb:cc:01", "Src: 52:54:00:12", "Type: 0x0800"],
      },
      {
        layer: 3,
        name: "IPv4",
        state: "active",
        fields: ["Src: 10.0.1.12", "Dst: 198.51.100.4", "TTL: 64"],
      },
      {
        layer: 4,
        name: "TCP",
        state: "added",
        fields: ["51422 → 443", "[SYN]", "Win: 64240"],
      },
    ],
  },
  {
    id: "step-5",
    badge: "VUE D'ENSEMBLE",
    title: "5. Réponse PDU volumétrique sur le tunnel VXLAN",
    description:
      "L'architecture complète est visible : chaque nom est inscrit dans son cube, chaque ticket complémentaire occupe un créneau dégagé et les flèches de communication restent 100 % lisibles.",
    operations: [
      "Transit du mini-cube PDU le long du tunnel VXLAN pointillé",
      "Aucune collision entre cubes, flèches, badges de liens et tickets",
      "Rendu harmonisé en thème Crème comme en Mode Sombre",
    ],
    active: [
      "host-platform",
      "hv-platform",
      "vm-app",
      "ct-api",
      "vswitch-pad",
      "vswitch",
      "link-vm-sw",
      "link-ct-sw",
    ],
    packet: {
      from: "vswitch",
      to: "ct-api",
      label: "HTTP/2 200 OK (TLS 1.3)",
      labelOffset: { x: 24, y: 24 },
      tone: "response",
      shape: "cube",
    },
    headers: [
      {
        layer: 0,
        name: "VXLAN :4789",
        state: "active",
        fields: ["Flags: I=1", "VNI: 5001 (24 bits)"],
      },
      {
        layer: 4,
        name: "TCP",
        state: "active",
        fields: ["443 → 51422", "[PSH, ACK]"],
      },
      {
        layer: 7,
        name: "HTTPS",
        state: "active",
        fields: ["200 OK", "text/html"],
      },
    ],
  },
];

const PALETTE_SWATCHES: { tone: IsoTone; title: string; usage: string }[] = [
  { tone: "hardware", title: "Matériel", usage: "Serveur, CPU, RAM, NIC" },
  { tone: "hypervisor", title: "Hyperviseur", usage: "ESXi, KVM, VMCS, Noyau" },
  { tone: "vm", title: "VM", usage: "OS invité, vCPU, EPT" },
  { tone: "container", title: "Conteneur", usage: "Namespaces, cgroups, Pod" },
  { tone: "network", title: "Réseau / OSI", usage: "Switch, Routeur, DNS" },
  { tone: "packet", title: "Paquet / Trap", usage: "Segment émis, VM exit" },
  { tone: "ok", title: "Validation", usage: "Réponse ACK, État sain" },
];

export function PrimitivesDemo() {
  const [stepIdx, setStepIdx] = useState(0);
  const step = DEMO_STEPS[stepIdx];
  const nextStep = DEMO_STEPS[stepIdx + 1];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        setStepIdx((i) => Math.min(DEMO_STEPS.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setStepIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "r" || e.key === "R") {
        setStepIdx(0);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <NextLink
              href="/"
              aria-label="Accueil du cours"
              className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--border-strong)]"
            >
              <BrandLogo size={34} />
            </NextLink>
            <div>
              <p className="font-mono text-sm font-bold tracking-tight flex items-center gap-1.5">
                <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent-fg)]">
                  Strate
                </span>
                <span>· Labo Isométrique</span>
              </p>
              <p className="font-mono text-[11px] text-[var(--fg-muted)]">
                Zoom adaptatif · Cubes arrondis à icônes · Flèches découpées aux bords
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NextLink
              href="/"
              className="btn-tactile rounded-lg bg-[var(--accent)] px-3 py-1.5 font-mono text-xs font-bold text-[var(--accent-fg)]"
            >
              ← Sommaire des 30 leçons
            </NextLink>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-8 flex flex-col gap-4">
            <SceneRenderer
              blueprint={DEMO_BLUEPRINT}
              steps={DEMO_STEPS}
              stepIndex={stepIdx}
              topOverlay={
                <PduInspector headers={step.headers} metrics={step.metrics} />
              }
              topActions={
                <button
                  type="button"
                  onClick={() => setStepIdx(0)}
                  className="btn-tactile rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs font-medium cursor-pointer"
                >
                  ↺ Rejouer
                </button>
              }
            />

            <nav
              aria-label="Progression dans la démonstration"
              className="card-editorial px-4 py-3.5"
            >
              <div className="mb-2.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                <span>Dans cette démo</span>
                <span>
                  Étape {stepIdx + 1} sur {DEMO_STEPS.length}
                </span>
              </div>
              <ol className="grid grid-cols-5 gap-2">
                {DEMO_STEPS.map((s, idx) => {
                  const isCurrent = idx === stepIdx;
                  const isDone = idx < stepIdx;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setStepIdx(idx)}
                        aria-current={isCurrent ? "step" : undefined}
                        className="group flex w-full flex-col items-center gap-1.5 rounded-lg p-1.5 text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--border-strong)]"
                      >
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full border font-mono text-xs font-bold transition-colors ${
                            isCurrent
                              ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)]"
                              : isDone
                                ? "border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent-fg)]"
                                : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span
                          className={`line-clamp-1 font-mono text-[10.5px] ${
                            isCurrent
                              ? "font-bold text-[var(--fg)]"
                              : "text-[var(--fg-muted)]"
                          }`}
                        >
                          {s.badge}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>

          <aside className="lg:col-span-4 flex flex-col gap-4">
            <div
              aria-live="polite"
              className="card-editorial flex flex-col gap-4 p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  Étape {stepIdx + 1} / {DEMO_STEPS.length}
                </span>
                <span className="rounded-md border border-[var(--border-strong)] bg-[var(--info-soft)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--info-fg)]">
                  {step.badge}
                </span>
              </div>

              <h2 className="font-mono text-lg font-bold leading-snug">
                {step.title}
              </h2>

              <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
                {step.description}
              </p>

              {step.operations && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3.5">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    Améliorations visibles
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed">
                    {step.operations.map((op) => (
                      <li key={op} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[var(--accent-soft)] font-mono text-[11px] font-bold text-[var(--accent-fg)]"
                        >
                          +
                        </span>
                        <span>{op}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-1 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  disabled={stepIdx === 0}
                  className="btn-tactile rounded-lg bg-[var(--bg-elevated)] px-3.5 py-2 font-mono text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  ← Retour
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setStepIdx((i) =>
                      i < DEMO_STEPS.length - 1 ? i + 1 : 0
                    )
                  }
                  className="btn-tactile flex-1 rounded-lg bg-[var(--accent)] px-3.5 py-2 font-mono text-xs font-bold text-[var(--accent-fg)] cursor-pointer text-left truncate"
                >
                  {nextStep
                    ? `Suivant : ${nextStep.badge} →`
                    : "Recommencer la démo ↺"}
                </button>
              </div>
            </div>

            <div className="card-editorial p-4">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                Nuancier arrondi &amp; biseauté (7 familles)
              </h3>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {PALETTE_SWATCHES.map((sw) => (
                  <div
                    key={sw.tone}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)]/60 px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold">{sw.title}</p>
                      <p className="truncate text-[11px] text-[var(--fg-muted)]">
                        {sw.usage}
                      </p>
                    </div>
                    <IsoCanvas
                      width={72}
                      height={58}
                      bounds={SWATCH_BOUNDS}
                      paddingX={6}
                      paddingY={5}
                      maxScale={22}
                      gridStep={2}
                      title={`Échantillon ${sw.title}`}
                      className="w-[72px] shrink-0 border-none bg-transparent"
                    >
                      <IsoCube
                        x={-0.65}
                        y={-0.65}
                        z={0}
                        dx={1.3}
                        dy={1.3}
                        dz={1.08}
                        tone={sw.tone}
                        icon="none"
                        elevateOnActive={false}
                      />
                    </IsoCanvas>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
