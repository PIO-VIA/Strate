"use client";

import { useEffect, useMemo, useState } from "react";
import {
  IsoCanvas,
  IsoCube,
  IsoLabel,
  IsoPlatform,
  Link as IsoLink,
  Packet,
  type PacketTone,
} from "@/components/iso";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  computeActiveHistory,
  resolveElementState,
  type IsoBounds3D,
  type IsoPoint3D,
  type IsoTone,
} from "@/lib/iso";

type DemoStep = {
  id: string;
  badge: string;
  title: string;
  description: string;
  operations: string[];
  active: string[];
  packet?: {
    from: IsoPoint3D;
    to: IsoPoint3D;
    via?: IsoPoint3D[];
    label: string;
    labelOffset?: { x?: number; y?: number };
    tone: PacketTone;
    shape: "dot" | "cube";
  };
  headers?: { layer: string; name: string; detail: string; tone: IsoTone }[];
};

// Boîte 3D incluant les couloirs latéraux externes réservés aux tickets (aucun chevauchement sur les volumes)
const FULL_SCENE_BOUNDS: IsoBounds3D = {
  minX: -3.2,
  maxX: 3.4,
  minY: -4.5,
  maxY: 4.1,
  minZ: -0.6,
  maxZ: 2.9,
};

// Aux étapes 1 à 3 (avant le switch), cadrage centré sur l'hôte et ses tickets périphériques
const HOST_ONLY_BOUNDS: IsoBounds3D = {
  minX: -3.2,
  maxX: 3.4,
  minY: -1.6,
  maxY: 4.1,
  minZ: -0.6,
  maxZ: 2.6,
};

const SWATCH_BOUNDS: IsoBounds3D = {
  minX: -0.65,
  maxX: 0.65,
  minY: -0.65,
  maxY: 0.65,
  minZ: 0,
  maxZ: 1.1,
};

const DEMO_STEPS: DemoStep[] = [
  {
    id: "step-1",
    badge: "SOCLE MATÉRIEL",
    title: "1. Serveur physique nu (Bare-Metal)",
    description:
      "Le socle matériel s'affiche au centre. Son ticket descriptif est déporté sous l'arête avant dans la marge externe avec un point d'attache sur la tranche : l'espace supérieur du plateau reste 100 % libre pour les couches suivantes.",
    operations: [
      "Centrage automatique par boîte englobante 3D (fitIsoBounds)",
      "Ticket déporté en gouttière basse (aucune obstruction verticale +Z)",
      "Point d'ancrage précis connectorTo sur la tranche du serveur",
    ],
    active: ["host-platform", "host-label"],
    headers: [
      {
        layer: "HW",
        name: "x86_64 · VT-x",
        detail: "16 cœurs · 64 Go ECC",
        tone: "hardware",
      },
    ],
  },
  {
    id: "step-2",
    badge: "RING -1 / HYPERVISEUR",
    title: "2. Insertion de la couche Hyperviseur",
    description:
      "La dalle Hyperviseur se pose sur le serveur (z = 0.36) sans être gênée par le ticket du matériel. Son propre ticket s'ancre dans le couloir latéral droit en pointant directement sur sa tranche.",
    operations: [
      "Empilement vertical net sur l'axe Z (aucun ticket au milieu du plateau)",
      "Ticket Hyperviseur déporté dans la gouttière droite",
      "Atténuation automatique du socle matériel vu à l'étape 1",
    ],
    active: ["hv-platform", "hv-label"],
    headers: [
      {
        layer: "HW",
        name: "Serveur Hôte",
        detail: "Actif en arrière-plan",
        tone: "hardware",
      },
      {
        layer: "HV",
        name: "KVM / VMCS",
        detail: "EPT activé · Ring -1",
        tone: "hypervisor",
      },
    ],
  },
  {
    id: "step-3",
    badge: "ISOLATION",
    title: "3. Instanciation d'une VM et d'un Conteneur",
    description:
      "Les cubes VM et Conteneur prennent place sur la dalle Hyperviseur totalement dégagée. Leurs tickets d'adressage sont placés dans la gouttière extérieure gauche pour laisser chaque face et badge lisibles.",
    operations: [
      "Apparition dégagée des cubes VM-Web et Pod-API sur l'hyperviseur",
      "Tickets réseau déportés à gauche avec ligne de rappel sur la face externe",
      "Zéro collision entre les volumes empilés et les étiquettes antérieures",
    ],
    active: ["vm-app", "ct-api", "vm-ip-label", "ct-ip-label"],
    headers: [
      {
        layer: "VM",
        name: "VM-Web",
        detail: "10.0.1.12 · vNIC virtio",
        tone: "vm",
      },
      {
        layer: "CT",
        name: "Pod-API",
        detail: "10.244.0.8 · netns",
        tone: "container",
      },
    ],
  },
  {
    id: "step-4",
    badge: "COMMUTATION & TRANSIT",
    title: "4. Switch virtuel, liens et paquet en transit",
    description:
      "Le commutateur réseau apparaît en haut à droite (son ticket est placé au-dessus de son sommet libre). Le paquet SYN circule sur le lien L2 avec sa bulle décalée hors des cubes.",
    operations: [
      "Recentrage fluide focusBounds englobant le vSwitch",
      "Ticket du switch placé au-dessus du sommet (aucun objet empilé dessus)",
      "Animation Packet (mode dot) sur le Trunk L2 dégagé",
    ],
    active: ["vm-app", "vswitch", "link-vm-sw", "link-ct-sw", "sw-label"],
    packet: {
      from: { x: -0.55, y: -0.65, z: 1.35 },
      to: { x: 0.55, y: -2.05, z: 1.15 },
      label: "TCP SYN · seq=0 → :443",
      labelOffset: { x: -18, y: -24 },
      tone: "request",
      shape: "dot",
    },
    headers: [
      {
        layer: "L2",
        name: "Ethernet II",
        detail: "52:54:00:12 → aa:bb:cc:01",
        tone: "network",
      },
      {
        layer: "L3",
        name: "IPv4",
        detail: "10.0.1.12 → 198.51.100.4 · TTL 64",
        tone: "vm",
      },
      {
        layer: "L4",
        name: "TCP",
        detail: "51422 → 443 [SYN]",
        tone: "packet",
      },
    ],
  },
  {
    id: "step-5",
    badge: "ENCAPSULATION PDU",
    title: "5. Vue complète sans aucune obstruction",
    description:
      "Même lorsque toute l'architecture et l'ensemble des tickets sont visibles simultanément, chaque ticket occupe son propre couloir périphérique (gauche, bas, droite, haut) sans masquer aucun volume 3D.",
    operations: [
      "Validation de non-chevauchement sur l'ensemble des 5 tickets",
      "Bascule du composant Packet en mode volumétrique (shape='cube')",
      "Inspection simultanée de la pile d'en-têtes L2 → L7 dans le bandeau",
    ],
    active: [
      "host-platform",
      "hv-platform",
      "vm-app",
      "ct-api",
      "vswitch",
      "link-vm-sw",
      "link-ct-sw",
    ],
    packet: {
      from: { x: 1.35, y: -2.05, z: 1.0 },
      via: [
        { x: 1.35, y: -0.6, z: 1.05 },
        { x: 1.35, y: 1.9, z: 1.15 },
      ],
      to: { x: 0.2, y: 1.9, z: 1.25 },
      label: "HTTP/2 200 OK (TLS 1.3)",
      labelOffset: { x: 28, y: 24 },
      tone: "response",
      shape: "cube",
    },
    headers: [
      {
        layer: "L2",
        name: "Eth + 802.1Q",
        detail: "VLAN 20 · FCS OK",
        tone: "network",
      },
      {
        layer: "L3",
        name: "IPv4",
        detail: "TTL 63 · Proto 6",
        tone: "vm",
      },
      {
        layer: "L4",
        name: "TCP",
        detail: "443 → 51422 [PSH,ACK]",
        tone: "ok",
      },
      {
        layer: "L6-7",
        name: "TLS 1.3 + HTTP",
        detail: "GET /index.html",
        tone: "hypervisor",
      },
    ],
  },
];

const PALETTE_SWATCHES: { tone: IsoTone; title: string; usage: string }[] = [
  { tone: "hardware", title: "Matériel", usage: "Serveur, CPU, RAM, NIC" },
  { tone: "hypervisor", title: "Hyperviseur", usage: "ESXi, KVM, VMCS, Noyau" },
  { tone: "vm", title: "VM", usage: "OS invité, vCPU, EPT" },
  { tone: "container", title: "Conteneur", usage: "Namespaces, cgroups, Pod" },
  { tone: "network", title: "Réseau / OSI", usage: "Switch, Routeur, Couches" },
  { tone: "packet", title: "Paquet / Trap", usage: "Segment émis, VM exit" },
  { tone: "ok", title: "Validation", usage: "Réponse ACK, État sain" },
];

export function PrimitivesDemo() {
  const [stepIdx, setStepIdx] = useState(0);
  const step = DEMO_STEPS[stepIdx];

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

  const currentActive = useMemo(() => new Set(step.active), [step.active]);
  const activeHistory = useMemo(
    () => computeActiveHistory(DEMO_STEPS, stepIdx),
    [stepIdx]
  );

  const stateOf = (id: string) =>
    resolveElementState(id, currentActive, activeHistory);

  // Tant que le switch n'a pas encore été découvert, on centre sur le bloc serveur seul
  const focusBounds = activeHistory.has("vswitch")
    ? FULL_SCENE_BOUNDS
    : HOST_ONLY_BOUNDS;

  const nextStep = DEMO_STEPS[stepIdx + 1];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Barre supérieure */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg-elevated)]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-fg)]">
              ISO
            </span>
            <div>
              <p className="font-mono text-sm font-bold tracking-tight">
                Virtualisation, Réseau &{" "}
                <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent-fg)]">
                  Cloud
                </span>
              </p>
              <p className="font-mono text-[11px] text-[var(--fg-muted)]">
                Phase 2 · Laboratoire de validation des primitives isométriques
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 font-mono text-[11px] text-[var(--fg-muted)]">
              Projection 30° · SVG pur
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Contenu principal : Scène + Panneau d'étape */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Colonne centrale/gauche : Scène SVG + Frise */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-[var(--fg-muted)]">
                  Démonstration technique / Validation visuelle des primitives
                </p>
                <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-bold tracking-tight">
                  Banc d&apos;essai isométrique
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="rounded-full border border-[var(--border-strong)] bg-[var(--warn-soft)] px-2.5 py-0.5 text-[var(--warn-fg)]">
                  cos(30°) · sin(30°)
                </span>
                <span className="rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[var(--accent-fg)]">
                  {DEMO_STEPS.length} étapes
                </span>
              </div>
            </div>

            <IsoCanvas
              width={840}
              height={440}
              bounds={FULL_SCENE_BOUNDS}
              focusBounds={focusBounds}
              paddingX={72}
              paddingY={36}
              maxScale={34}
              title="Scène de démonstration des primitives isométriques"
              description="Illustration interactive centrée d'un serveur physique, d'un hyperviseur, d'une VM, d'un conteneur et d'un commutateur virtuel avec tickets périphériques sans chevauchement."
              legend={[
                { label: "requête (dot)", tone: "request" },
                { label: "réponse (cube PDU)", tone: "response" },
                { label: "contrôle / L2", tone: "control" },
              ]}
              topOverlay={
                step.headers && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {step.headers.map((h) => (
                      <div
                        key={`${h.layer}-${h.name}`}
                        className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)]/95 px-2.5 py-1.5 shadow-xs"
                      >
                        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">
                          <span className="font-bold text-[var(--fg)]">
                            {h.layer}
                          </span>
                          <span>· {h.name}</span>
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-semibold text-[var(--fg)]">
                          {h.detail}
                        </div>
                      </div>
                    ))}
                  </div>
                )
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
            >
              {/* 1. Socle Serveur Physique (sans texte interne concurrent : identifié par son ticket dédié) */}
              <IsoPlatform
                x={-2.0}
                y={-1.2}
                z={0}
                dx={4.2}
                dy={4.3}
                dz={0.34}
                tone="hardware"
                state={stateOf("host-platform")}
              />

              {/* 2. Dalle Hyperviseur posée sur le serveur */}
              <IsoPlatform
                x={-1.75}
                y={-0.95}
                z={0.36}
                dx={3.7}
                dy={3.8}
                dz={0.3}
                tone="hypervisor"
                state={stateOf("hv-platform")}
                elevateOnActive
              />

              {/* 3. Commutateur virtuel dans l'axe isométrique supérieur droit */}
              <IsoPlatform
                x={-0.3}
                y={-4.15}
                z={0}
                dx={2.3}
                dy={2.3}
                dz={0.24}
                tone="hardware"
                dashed
                state={stateOf("vswitch")}
              />
              <IsoCube
                x={-0.05}
                y={-3.9}
                z={0.26}
                dx={1.8}
                dy={1.85}
                dz={1.5}
                tone="network"
                state={stateOf("vswitch")}
                label="vSwitch"
                sublabel="br0 · L2"
                shadowDropZ={0.24}
              />

              {/* 4. Cubes VM (arrière-gauche de l'hôte) & Conteneur (avant-gauche de l'hôte) */}
              <IsoCube
                x={-1.45}
                y={-0.65}
                z={0.68}
                dx={1.55}
                dy={1.55}
                dz={1.35}
                tone="vm"
                state={stateOf("vm-app")}
                label="VM-Web"
                sublabel="vNIC · eth0"
                shadowDropZ={0.66}
              />

              <IsoCube
                x={-1.35}
                y={1.15}
                z={0.68}
                dx={1.55}
                dy={1.55}
                dz={1.2}
                tone="container"
                state={stateOf("ct-api")}
                label="Pod-API"
                sublabel="veth0 · ns"
                shadowDropZ={0.66}
              />

              {/* 5. Liens isométriques alignés sur les axes à 30° */}
              <IsoLink
                from={{ x: -0.55, y: -0.65, z: 1.35 }}
                to={{ x: 0.55, y: -2.05, z: 1.15 }}
                state={stateOf("link-vm-sw")}
                bidirectional
                label="Trunk L2"
              />
              <IsoLink
                from={{ x: 0.2, y: 1.9, z: 1.25 }}
                via={[
                  { x: 1.35, y: 1.9, z: 1.15 },
                  { x: 1.35, y: -0.6, z: 1.05 },
                ]}
                to={{ x: 1.35, y: -2.05, z: 1.0 }}
                state={stateOf("link-ct-sw")}
                dashed
                label="VXLAN :4789"
              />

              {/* 6. Tickets périphériques (gouttières externes : bas, droite, gauche, haut — 0 occlusion +Z) */}

              {/* Gouttière basse : Ticket du Serveur Hôte sous la pointe avant (comme « 👤 vous » sur la référence) */}
              <IsoLabel
                x={2.2}
                y={3.1}
                z={0}
                offsetY={28}
                text="Serveur x86_64 · VT-x"
                prefix="⚙"
                state={stateOf("host-label")}
                connectorTo={{ x: 2.2, y: 3.1, z: 0.16 }}
              />

              {/* Gouttière droite : Ticket de la dalle Hyperviseur pointant sur sa tranche droite */}
              <IsoLabel
                x={2.7}
                y={-0.6}
                z={0.5}
                offsetX={62}
                offsetY={4}
                text="Hyperviseur Type 1"
                tone="hypervisor"
                state={stateOf("hv-label")}
                connectorTo={{ x: 1.95, y: -0.2, z: 0.52 }}
              />

              {/* Gouttière haute-gauche : Ticket IP de VM-Web pointant sur sa face gauche */}
              <IsoLabel
                x={-2.1}
                y={-0.1}
                z={1.55}
                offsetX={-82}
                offsetY={-12}
                text="10.0.1.12/24"
                prefix="→"
                tone="vm"
                state={stateOf("vm-ip-label")}
                connectorTo={{ x: -1.45, y: 0.12, z: 1.45 }}
              />

              {/* Gouttière basse-gauche : Ticket IP de Pod-API pointant sur sa face gauche */}
              <IsoLabel
                x={-2.0}
                y={2.1}
                z={1.25}
                offsetX={-76}
                offsetY={10}
                text="10.244.0.8/16"
                prefix="→"
                tone="container"
                state={stateOf("ct-ip-label")}
                connectorTo={{ x: -1.35, y: 1.92, z: 1.28 }}
              />

              {/* Gouttière haute-droite : Ticket du vSwitch dégagé au-dessus de son sommet */}
              <IsoLabel
                x={0.85}
                y={-2.95}
                z={2.65}
                offsetY={-14}
                text="Table MAC + ARP"
                tone="network"
                state={stateOf("sw-label")}
                connectorTo={{ x: 0.85, y: -2.95, z: 1.76 }}
              />

              {/* 7. Paquet animé de l'étape courante */}
              {step.packet && (
                <Packet
                  from={step.packet.from}
                  to={step.packet.to}
                  via={step.packet.via}
                  label={step.packet.label}
                  labelOffset={step.packet.labelOffset}
                  tone={step.packet.tone}
                  shape={step.packet.shape}
                />
              )}
            </IsoCanvas>

            {/* Frise cliquable des étapes */}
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
                              ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs"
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

          {/* Colonne droite : Explication de l'étape + Palette de référence */}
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

              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3.5">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Primitives sollicitées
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

              <p className="text-center font-mono text-[10.5px] text-[var(--fg-muted)]">
                Clavier : <kbd className="rounded border border-[var(--border)] px-1">←</kbd>{" "}
                <kbd className="rounded border border-[var(--border)] px-1">→</kbd> étape ·{" "}
                <kbd className="rounded border border-[var(--border)] px-1">R</kbd> rejouer
              </p>
            </div>

            {/* Nuancier des 7 familles isométriques */}
            <div className="card-editorial p-4">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                Palette sémantique (3 faces : dessus · gauche · droite)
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
                      width={68}
                      height={54}
                      bounds={SWATCH_BOUNDS}
                      paddingX={8}
                      paddingY={6}
                      maxScale={20}
                      gridStep={2}
                      title={`Échantillon ${sw.title}`}
                      className="w-[68px] shrink-0 border-none bg-transparent"
                    >
                      <IsoCube
                        x={-0.65}
                        y={-0.65}
                        z={0}
                        dx={1.3}
                        dy={1.3}
                        dz={1.1}
                        tone={sw.tone}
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
