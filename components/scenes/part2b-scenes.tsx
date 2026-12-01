"use client";

import React from "react";
import { useIsoContext } from "@/components/iso";
import {
  gutterLabel,
  type SceneBlueprint,
} from "@/components/iso/SceneRenderer";
import { projectIso } from "@/lib/iso";

type WaveformCartoucheProps = {
  stepIndex: number;
};

/**
 * Cartouche d'oscilloscope SVG dédié à la leçon 2.9 (Couche 1 · Physique).
 * Projeté dans le couloir inférieur dégagé sous les trois médiums physiques
 * sans aucun chevauchement avec les cubes TX/RX ni avec les liens.
 */
function PhysicalWaveformCartouche({ stepIndex }: WaveformCartoucheProps) {
  const { viewport } = useIsoContext();
  const center = projectIso({ x: 2.35, y: 2.95, z: 0 }, viewport);

  const boxW = 336;
  const boxH = 82;
  const x0 = -boxW / 2;
  const y0 = -boxH / 2 + 12;

  // Sélection du tracé de signal selon l'étape active (0 à 6)
  let modeLabel = "PRÉAMBULE 10101010 + SFD 10101011";
  let subInfo = "Synchronisation horloge TX → SerDes";
  let waveNodes: React.ReactNode = null;

  if (stepIndex === 0) {
    // Étape 1 : Créneaux d'horloge Préambule (10101010) + SFD final (10101011)
    modeLabel = "PRÉAMBULE (7× 10101010) + SFD (10101011)";
    subInfo = "56 bits d'alternance + délimiteur final « 11 »";
    const sqPath =
      "M -150 18 L -150 -4 L -134 -4 L -134 18 L -118 18 L -118 -4 L -102 -4 L -102 18 " +
      "L -86 18 L -86 -4 L -70 -4 L -70 18 L -54 18 L -54 -4 L -38 -4 L -38 18 " +
      "L -22 18 L -22 -4 L -6 -4 L -6 18 L 10 18 L 10 -4 L 26 -4 L 26 18 " +
      "L 42 18 L 42 -4 L 58 -4 L 58 18";
    const sfdHighlight = "M 58 18 L 58 -6 L 106 -6 L 106 18 L 146 18";

    waveNodes = (
      <g>
        <line
          x1={-154}
          y1={7}
          x2={152}
          y2={7}
          stroke="var(--iso-link)"
          strokeOpacity={0.22}
          strokeDasharray="3 3"
        />
        <path
          d={sqPath}
          fill="none"
          stroke="var(--iso-net-left)"
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        <path
          d={sfdHighlight}
          fill="none"
          stroke="var(--iso-ok-left)"
          strokeWidth={2.8}
          strokeLinejoin="round"
        />
        <rect
          x={56}
          y={-15}
          width={54}
          height={13}
          rx={4}
          fill="var(--iso-ok-left)"
          opacity={0.25}
        />
        <text
          x={83}
          y={-6}
          textAnchor="middle"
          fill="var(--iso-link)"
          className="font-mono text-[8.5px] font-bold"
        >
          SFD «11»
        </text>
      </g>
    );
  } else if (stepIndex === 1) {
    // Étape 2 : Encodage en ligne Manchester (gauche) vs paliers PAM-4 (droite)
    modeLabel = "ENCODAGE EN LIGNE : MANCHESTER & PAM-4";
    subInfo = "Transitions garanties · 4 niveaux (00, 01, 10, 11)";
    const manchesterPath =
      "M -150 18 L -138 18 L -138 -4 L -126 -4 L -114 -4 L -114 18 " +
      "L -102 18 L -102 -4 L -90 -4 L -90 18 L -78 18 L -78 -4 L -66 -4 L -66 18 L -52 18";
    const pam4Path =
      "M -18 22 L 8 22 L 8 2 L 34 2 L 34 -10 L 60 -10 L 60 11 L 86 11 L 86 -10 L 112 -10 L 112 22 L 146 22";

    waveNodes = (
      <g>
        {[-10, 2, 11, 22].map((lvl) => (
          <line
            key={lvl}
            x1={-22}
            y1={lvl}
            x2={148}
            y2={lvl}
            stroke="var(--iso-link)"
            strokeOpacity={0.18}
            strokeDasharray="2 3"
          />
        ))}
        <path
          d={manchesterPath}
          fill="none"
          stroke="var(--iso-net-left)"
          strokeWidth={2.3}
          strokeLinejoin="round"
        />
        <line
          x1={-35}
          y1={-12}
          x2={-35}
          y2={25}
          stroke="var(--iso-link)"
          strokeOpacity={0.35}
        />
        <path
          d={pam4Path}
          fill="none"
          stroke="var(--iso-vm-left)"
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
        <text
          x={-102}
          y={-9}
          textAnchor="middle"
          fill="var(--iso-link)"
          className="font-mono text-[8.5px] font-semibold"
        >
          Manchester
        </text>
        <text
          x={65}
          y={-13}
          textAnchor="middle"
          fill="var(--iso-link)"
          className="font-mono text-[8.5px] font-semibold"
        >
          PAM-4 (2 bits/symbole)
        </text>
      </g>
    );
  } else if (stepIndex === 2) {
    // Étape 3 : Paire torsadée cuivre 1000BASE-T — tensions différentielles +V / -V
    modeLabel = "CUIVRE RJ45 (1000BASE-T) · PAIRE DIFFÉRENTIELLE";
    subInfo = "Brin D+ (+V) et brin D− (−V) à réjection de bruit";
    const dPlus =
      "M -150 7 L -126 -7 L -98 -7 L -76 7 L -50 20 L -22 20 L 4 -7 L 34 -7 L 58 20 L 86 7 L 114 -7 L 146 -7";
    const dMinus =
      "M -150 7 L -126 21 L -98 21 L -76 7 L -50 -6 L -22 -6 L 4 21 L 34 21 L 58 -6 L 86 7 L 114 21 L 146 21";

    waveNodes = (
      <g>
        <line
          x1={-152}
          y1={7}
          x2={150}
          y2={7}
          stroke="var(--iso-link)"
          strokeOpacity={0.25}
          strokeDasharray="3 3"
        />
        <path
          d={dMinus}
          fill="none"
          stroke="var(--iso-link)"
          strokeOpacity={0.65}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <path
          d={dPlus}
          fill="none"
          stroke="var(--iso-net-left)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <text
          x={132}
          y={-10}
          textAnchor="end"
          fill="var(--iso-link)"
          className="font-mono text-[8.5px] font-bold"
        >
          D+ (+V) / D− (−V)
        </text>
      </g>
    );
  } else if (stepIndex === 3) {
    // Étape 4 : Impulsions optiques laser (gauche) + Porteuse radio modulée QAM/OFDM (droite)
    modeLabel = "FIBRE OPTIQUE (PHOTONS λ) & RADIO WI-FI (OFDM/QAM)";
    subInfo = "Impulsions laser silice vs modulation amplitude/phase RF";
    const opticalPulses =
      "M -150 20 L -138 20 L -133 -8 L -126 -8 L -121 20 " +
      "L -104 20 L -99 -8 L -80 -8 L -75 20 " +
      "L -58 20 L -53 -8 L -46 -8 L -41 20 L -26 20";
    const rfWave =
      "M -8 8 Q 0 -12, 8 8 T 24 8 Q 32 -5, 40 8 T 56 8 " +
      "Q 64 -15, 72 8 T 88 8 Q 96 -15, 104 8 T 120 8 Q 128 -6, 136 8 L 148 8";

    waveNodes = (
      <g>
        <path
          d={opticalPulses}
          fill="none"
          stroke="var(--iso-vm-left)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <line
          x1={-17}
          y1={-12}
          x2={-17}
          y2={25}
          stroke="var(--iso-link)"
          strokeOpacity={0.35}
        />
        <path
          d={rfWave}
          fill="none"
          stroke="var(--iso-ok-left)"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <text
          x={-88}
          y={-11}
          textAnchor="middle"
          fill="var(--iso-link)"
          className="font-mono text-[8.5px] font-semibold"
        >
          Laser 1310 nm
        </text>
        <text
          x={72}
          y={-11}
          textAnchor="middle"
          fill="var(--iso-link)"
          className="font-mono text-[8.5px] font-semibold"
        >
          Onde QAM / OFDM
        </text>
      </g>
    );
  } else if (stepIndex === 4) {
    // Étape 5 : Débit (T_ser court) vs Latence de propagation (~200 000 km/s) + Atténuation / SNR
    modeLabel = "SÉRIALISATION (12,3 µs) VS PROPAGATION (5 µs/km)";
    subInfo = "Atténuation dB/km le long du lien · Limite Shannon SNR";
    const envTop = "M -146 -10 Q 0 -2, 146 3";
    const envBot = "M -146 24 Q 0 16, 146 11";
    const attenSignal =
      "M -146 7 L -136 -9 L -124 23 L -112 -8 L -100 22 L -82 7 " +
      "L -40 7 L -30 -3 L -18 17 L -6 -2 L 6 16 L 20 7 " +
      "L 76 7 L 86 2 L 98 12 L 110 3 L 122 11 L 146 7";

    waveNodes = (
      <g>
        <path
          d={envTop}
          fill="none"
          stroke="var(--iso-link)"
          strokeOpacity={0.35}
          strokeDasharray="4 3"
        />
        <path
          d={envBot}
          fill="none"
          stroke="var(--iso-link)"
          strokeOpacity={0.35}
          strokeDasharray="4 3"
        />
        <path
          d={attenSignal}
          fill="none"
          stroke="var(--iso-net-left)"
          strokeWidth={2.3}
          strokeLinejoin="round"
        />
        <text
          x={-114}
          y={-11}
          textAnchor="middle"
          fill="var(--iso-link)"
          className="font-mono text-[8.5px] font-bold"
        >
          TX Fort SNR
        </text>
        <text
          x={112}
          y={-4}
          textAnchor="middle"
          fill="var(--iso-link)"
          className="font-mono text-[8.5px] font-bold"
        >
          RX Atténué (−dB)
        </text>
      </g>
    );
  } else if (stepIndex === 5) {
    // Étape 6 : Réception ADC + Verrouillage de phase PLL aux centres des symboles
    modeLabel = "RÉCEPTION PHY : ÉCHANTILLONNAGE ADC & VERROUILLAGE PLL";
    subInfo = "Points d'horloge verrouillés au centre de chaque bit";
    const rxAnalog =
      "M -150 18 C -140 18, -138 -5, -126 -5 C -114 -5, -112 18, -100 18 " +
      "C -88 18, -86 -5, -74 -5 C -62 -5, -60 18, -48 18 " +
      "C -36 18, -34 -5, -22 -5 C -10 -5, -8 18, 4 18 " +
      "C 16 18, 18 -5, 38 -5 L 82 -5 C 94 -5, 98 18, 114 18 L 146 18";
    const samplePts = [
      { x: -126, y: -5 },
      { x: -100, y: 18 },
      { x: -74, y: -5 },
      { x: -48, y: 18 },
      { x: -22, y: -5 },
      { x: 4, y: 18 },
      { x: 38, y: -5 },
      { x: 74, y: -5 },
    ];

    waveNodes = (
      <g>
        <path
          d={rxAnalog}
          fill="none"
          stroke="var(--iso-vm-left)"
          strokeWidth={2.3}
        />
        {samplePts.map((pt) => (
          <g key={pt.x}>
            <line
              x1={pt.x}
              y1={-12}
              x2={pt.x}
              y2={23}
              stroke="var(--iso-link)"
              strokeOpacity={0.22}
              strokeDasharray="2 2"
            />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={3.6}
              fill="var(--iso-ok-left)"
              stroke="var(--iso-link)"
              strokeWidth={1.3}
            />
          </g>
        ))}
      </g>
    );
  } else {
    // Étape 7 : Désérialisation série -> octets alignés remis au contrôleur MAC L2
    modeLabel = "DÉCODAGE PCS & DÉSÉRIALISATION → OCTETS COUCHE 2";
    subInfo = "Préambule/SFD consommés · Trame 1 518 octets livrée au MAC";
    const byteBlocks = [
      { x: -146, w: 66, label: "Dst MAC", fill: "var(--iso-vm-left)" },
      { x: -74, w: 66, label: "Src MAC", fill: "var(--iso-vm-left)" },
      { x: -2, w: 54, label: "0x0800", fill: "var(--iso-net-left)" },
      { x: 58, w: 50, label: "IPv4...", fill: "var(--iso-ok-left)" },
      { x: 114, w: 34, label: "FCS", fill: "var(--iso-net-left)" },
    ];

    waveNodes = (
      <g>
        {byteBlocks.map((blk) => (
          <g key={blk.label}>
            <rect
              x={blk.x}
              y={-6}
              width={blk.w}
              height={24}
              rx={5}
              fill={blk.fill}
              stroke="var(--iso-link)"
              strokeWidth={1.4}
            />
            <text
              x={blk.x + blk.w / 2}
              y={9}
              textAnchor="middle"
              fill="var(--iso-on-cube)"
              className="font-mono text-[9px] font-bold"
            >
              {blk.label}
            </text>
          </g>
        ))}
      </g>
    );
  }

  return (
    <g
      transform={`translate(${center.x.toFixed(2)}, ${center.y.toFixed(2)})`}
      style={{ pointerEvents: "none" }}
    >
      {/* Ombre franche du cartouche oscilloscope */}
      <rect
        x={x0}
        y={y0 + 3}
        width={boxW}
        height={boxH}
        rx={12}
        fill="var(--iso-pill-shadow)"
      />
      <rect
        x={x0}
        y={y0}
        width={boxW}
        height={boxH}
        rx={12}
        fill="var(--iso-pill-bg)"
        stroke="var(--iso-pill-border)"
        strokeWidth={1.6}
      />

      {/* Bandeau de titre de l'oscilloscope L1 */}
      <text
        x={x0 + 14}
        y={y0 + 16}
        fill="var(--iso-pill-fg)"
        className="font-mono text-[9.5px] font-bold tracking-tight"
      >
        ∿ {modeLabel}
      </text>

      {/* Zone du signal */}
      <g transform="translate(0, 6)">{waveNodes}</g>

      {/* Sous-légende technique */}
      <text
        x={0}
        y={y0 + boxH - 7}
        textAnchor="middle"
        fill="var(--iso-link)"
        opacity={0.78}
        className="font-mono text-[8.5px]"
      >
        {subInfo}
      </text>
    </g>
  );
}

export const part2bSceneBlueprints: Record<string, SceneBlueprint> = {
  // =========================================================================
  // 2.6 — COUCHE 4 · TRANSPORT (TCP Handshake, MSS, Fenêtre glissante & UDP)
  // =========================================================================
  "p2-6": {
    title: "Couche 4 — Multiplexage par ports, segments TCP et datagrammes UDP",
    description:
      "Architecture isométrique comparant un socket HTTPS TCP (:51422 → :443) avec fenêtre d'émission/réception et un socket DNS UDP (:58310 → :53) à travers le réseau IP.",
    width: 840,
    height: 440,
    paddingX: 66,
    paddingY: 38,
    maxScale: 29,
    lockCameraToFullBounds: true,
    legend: [
      { label: "segment TCP (données)", tone: "request" },
      { label: "SYN-ACK / ACK retour", tone: "response" },
      { label: "contrôle handshake", tone: "control" },
      { label: "datagramme UDP (8 o)", tone: "encap" },
    ],
    platforms: [
      // Hôte Émetteur A (gauche)
      {
        id: "host-a",
        x: -4.3,
        y: 0.8,
        z: 0,
        dx: 3.6,
        dy: 3.6,
        dz: 0.28,
        tone: "hardware",
      },
      {
        id: "l4-a",
        x: -4.1,
        y: 1.0,
        z: 0.3,
        dx: 3.2,
        dy: 3.2,
        dz: 0.34,
        tone: "network",
        elevateOnActive: true,
        shadowDropZ: 0.28,
      },
      // Réseau IP intermédiaire (centre)
      {
        id: "ip-net",
        x: -0.1,
        y: -1.1,
        z: 0,
        dx: 1.8,
        dy: 1.8,
        dz: 0.26,
        tone: "hardware",
        dashed: true,
      },
      // Serveur Récepteur B (droite)
      {
        id: "host-b",
        x: 2.6,
        y: -4.1,
        z: 0,
        dx: 3.6,
        dy: 3.6,
        dz: 0.28,
        tone: "hardware",
      },
      {
        id: "l4-b",
        x: 2.8,
        y: -3.9,
        z: 0.3,
        dx: 3.2,
        dy: 3.2,
        dz: 0.34,
        tone: "network",
        elevateOnActive: true,
        shadowDropZ: 0.28,
      },
    ],
    cubes: [
      // Sockets & Fenêtre TX sur Hôte A (aucun recouvrement sur l'axe u)
      {
        id: "sock-https-a",
        x: -3.95,
        y: 1.15,
        z: 0.66,
        dx: 1.35,
        dy: 1.35,
        dz: 1.25,
        tone: "vm",
        label: "App HTTPS",
        sublabel: ":51422 éph.",
        badge: "TCP",
        shadowDropZ: 0.64,
      },
      {
        id: "sock-dns-a",
        x: -3.95,
        y: 2.75,
        z: 0.66,
        dx: 1.3,
        dy: 1.3,
        dz: 1.0,
        tone: "container",
        label: "Client DNS",
        sublabel: ":58310 éph.",
        badge: "UDP",
        shadowDropZ: 0.64,
      },
      {
        id: "tx-win-a",
        x: -2.35,
        y: 1.2,
        z: 0.66,
        dx: 1.3,
        dy: 1.3,
        dz: 0.92,
        tone: "packet",
        label: "Fenêtre TX",
        sublabel: "cwnd · MSS",
        shadowDropZ: 0.64,
      },
      // Cœur de transit IP
      {
        id: "ip-core",
        x: 0.12,
        y: -0.88,
        z: 0.28,
        dx: 1.36,
        dy: 1.36,
        dz: 1.15,
        tone: "network",
        label: "Transit IP",
        sublabel: "L1 → L3",
        shadowDropZ: 0.26,
      },
      // Tampon RX & Sockets d'écoute sur Serveur B
      {
        id: "rx-buf-b",
        x: 2.95,
        y: -2.25,
        z: 0.66,
        dx: 1.3,
        dy: 1.3,
        dz: 0.92,
        tone: "ok",
        label: "Tampon RX",
        sublabel: "rwnd · Seq",
        shadowDropZ: 0.64,
      },
      {
        id: "sock-https-b",
        x: 4.5,
        y: -3.75,
        z: 0.66,
        dx: 1.35,
        dy: 1.35,
        dz: 1.25,
        tone: "vm",
        label: "Serveur TLS",
        sublabel: "Port :443",
        badge: "LISTEN",
        shadowDropZ: 0.64,
      },
      {
        id: "sock-dns-b",
        x: 4.55,
        y: -2.2,
        z: 0.66,
        dx: 1.3,
        dy: 1.3,
        dz: 1.0,
        tone: "container",
        label: "Serveur DNS",
        sublabel: "Port :53",
        badge: "UDP",
        shadowDropZ: 0.64,
      },
    ],
    anchors: {
      "port-a": { x: -1.05, y: 1.85, z: 1.15 },
      "port-net-in": { x: 0.12, y: -0.2, z: 0.95 },
      "port-net-out": { x: 1.48, y: -0.2, z: 0.95 },
      "port-b": { x: 2.95, y: -1.6, z: 1.15 },
      "port-udp-a": { x: -2.65, y: 3.4, z: 1.15 },
      "port-udp-b": { x: 4.55, y: -1.55, z: 1.15 },
      "port-rx-out": { x: 3.9, y: -2.25, z: 1.2 },
      "port-app-b": { x: 4.5, y: -3.05, z: 1.3 },
    },
    links: [
      {
        id: "link-a-net",
        from: "port-a",
        to: "port-net-in",
        bidirectional: true,
        label: "TCP",
      },
      {
        id: "link-net-b",
        from: "port-net-out",
        to: "port-b",
        bidirectional: true,
      },
      {
        id: "link-udp",
        from: "port-udp-a",
        to: "port-udp-b",
        via: [{ x: 1.1, y: 1.35, z: 0.85 }],
        dashed: true,
        label: "UDP 8 o (sans état)",
      },
      {
        id: "link-demux-b",
        from: "port-rx-out",
        to: "port-app-b",
      },
    ],
    packetRoutes: {
      "port-a->port-b": [
        { x: 0.12, y: -0.2, z: 0.95 },
        { x: 1.48, y: -0.2, z: 0.95 },
      ],
      "port-b->port-a": [
        { x: 1.48, y: -0.2, z: 0.95 },
        { x: 0.12, y: -0.2, z: 0.95 },
      ],
      "port-udp-a->port-udp-b": [{ x: 1.1, y: 1.35, z: 0.85 }],
    },
    labels: [
      // Gouttière gauche (espacement vertical > 65 px)
      gutterLabel({
        id: "lbl-a-l4",
        target: { x: -4.1, y: 2.1, z: 0.48 },
        side: "left",
        distance: 94,
        offsetY: -22,
        text: "Multiplexeur L4",
        tone: "network",
      }),
      gutterLabel({
        id: "lbl-a-ip",
        target: { x: -4.3, y: 3.7, z: 0.14 },
        side: "left",
        distance: 94,
        offsetY: 22,
        text: "Hôte A · 192.168.1.10",
        tone: "hardware",
      }),
      // Sommet libre du cube terminal ip-core
      gutterLabel({
        id: "lbl-mtu",
        target: { x: 0.8, y: -0.2, z: 1.43 },
        side: "top",
        distance: 34,
        text: "MTU 1500 · MSS 1460 o",
      }),
      // Gouttière droite (espacement vertical > 95 px)
      gutterLabel({
        id: "lbl-b-srv",
        target: { x: 5.85, y: -3.1, z: 1.35 },
        side: "right",
        distance: 96,
        offsetY: -20,
        text: "Socket :443 · HTTPS",
        tone: "vm",
      }),
      gutterLabel({
        id: "lbl-b-ip",
        target: { x: 6.2, y: -1.3, z: 0.14 },
        side: "right",
        distance: 96,
        offsetY: 22,
        text: "Serveur B · 203.0.113.50",
        tone: "hardware",
      }),
      // Gouttière basse (éphémères et éloignés horizontalement de > 280 px)
      gutterLabel({
        id: "lbl-udp-fast",
        target: { x: -3.3, y: 4.05, z: 0.9 },
        side: "bottom",
        distance: 34,
        text: "UDP : 0 RTT · Pas de Seq/Ack",
        tone: "container",
        ephemeral: true,
      }),
      gutterLabel({
        id: "lbl-rx-ack",
        target: { x: 5.1, y: -0.7, z: 0.48 },
        side: "bottom",
        distance: 34,
        text: "Checksum OK → ACK cumulatif",
        tone: "ok",
        ephemeral: true,
      }),
    ],
  },

  // =========================================================================
  // 2.7 — COUCHE 3 · RÉSEAU (IPv4, CIDR /24, Routage LPM, TTL & MTU 1400)
  // =========================================================================
  "p2-7": {
    title: "Couche 3 — Acheminement IPv4 de bout en bout, sauts TTL et MTU",
    description:
      "Topologie inter-réseaux reliant le LAN A (192.168.1.0/24) au LAN B (203.0.113.0/24) via deux routeurs R1 et R2 séparés par un lien tunnel WAN de MTU 1400.",
    width: 840,
    height: 430,
    paddingX: 68,
    paddingY: 38,
    maxScale: 29,
    lockCameraToFullBounds: true,
    legend: [
      { label: "paquet IPv4 (1500 o)", tone: "request" },
      { label: "fragments IP (MTU 1400)", tone: "encap" },
      { label: "réception & remise L4", tone: "response" },
    ],
    platforms: [
      {
        id: "lan-a",
        x: -4.9,
        y: 1.4,
        z: 0,
        dx: 2.5,
        dy: 2.5,
        dz: 0.26,
        tone: "hardware",
        dashed: true,
      },
      {
        id: "r1-base",
        x: -1.6,
        y: -0.4,
        z: 0,
        dx: 2.2,
        dy: 2.2,
        dz: 0.26,
        tone: "hardware",
      },
      {
        id: "r2-base",
        x: 1.5,
        y: -2.2,
        z: 0,
        dx: 2.2,
        dy: 2.2,
        dz: 0.26,
        tone: "hardware",
      },
      {
        id: "lan-b",
        x: 4.6,
        y: -4.0,
        z: 0,
        dx: 2.5,
        dy: 2.5,
        dz: 0.26,
        tone: "hardware",
        dashed: true,
      },
    ],
    cubes: [
      {
        id: "host-a",
        x: -4.5,
        y: 1.8,
        z: 0.28,
        dx: 1.7,
        dy: 1.7,
        dz: 1.35,
        tone: "vm",
        label: "Hôte A",
        sublabel: "192.168.1.10/24",
        badge: "TTL 64",
        shadowDropZ: 0.26,
      },
      {
        id: "router-r1",
        x: -1.3,
        y: -0.1,
        z: 0.28,
        dx: 1.6,
        dy: 1.6,
        dz: 1.45,
        tone: "network",
        label: "Routeur R1",
        sublabel: "GW 192.168.1.1",
        badge: "TTL 63",
        shadowDropZ: 0.26,
      },
      {
        id: "router-r2",
        x: 1.8,
        y: -1.9,
        z: 0.28,
        dx: 1.6,
        dy: 1.6,
        dz: 1.45,
        tone: "network",
        label: "Routeur R2",
        sublabel: "GW 203.0.113.1",
        badge: "TTL 62",
        shadowDropZ: 0.26,
      },
      {
        id: "host-b",
        x: 5.0,
        y: -3.6,
        z: 0.28,
        dx: 1.7,
        dy: 1.7,
        dz: 1.35,
        tone: "ok",
        label: "Serveur B",
        sublabel: "203.0.113.50/24",
        badge: "Proto 6",
        shadowDropZ: 0.26,
      },
    ],
    anchors: {
      "port-a-out": { x: -2.8, y: 2.55, z: 1.0 },
      "port-r1-in": { x: -1.3, y: 0.85, z: 1.0 },
      "port-r1-out": { x: 0.3, y: 0.5, z: 1.0 },
      "port-r2-in": { x: 1.8, y: -1.0, z: 1.0 },
      "port-r2-out": { x: 3.4, y: -1.25, z: 1.0 },
      "port-b-in": { x: 5.0, y: -2.75, z: 1.0 },
    },
    links: [
      {
        id: "link-a-r1",
        from: "port-a-out",
        to: "port-r1-in",
        label: "LAN /24",
      },
      {
        id: "link-r1-r2",
        from: "port-r1-out",
        to: "port-r2-in",
        dashed: true,
        label: "Tunnel MTU 1400",
      },
      {
        id: "link-r2-b",
        from: "port-r2-out",
        to: "port-b-in",
        label: "LAN .113.0/24",
      },
    ],
    labels: [
      // Gouttière gauche (écart vertical > 68 px)
      gutterLabel({
        id: "lbl-cidr-a",
        target: { x: -4.5, y: 2.6, z: 1.1 },
        side: "left",
        distance: 98,
        offsetY: -18,
        text: "AND /24 → hors LAN",
        tone: "vm",
      }),
      gutterLabel({
        id: "lbl-route-a",
        target: { x: -4.9, y: 3.5, z: 0.14 },
        side: "left",
        distance: 98,
        offsetY: 22,
        text: "0.0.0.0/0 via 192.168.1.1",
        tone: "network",
      }),
      // Gouttière haute sur cubes routeurs terminaux (non surmontés)
      gutterLabel({
        id: "lbl-r1-fib",
        target: { x: -0.5, y: 0.7, z: 1.73 },
        side: "top",
        distance: 40,
        text: "LPM · TTL 64→63 · Cksum",
        tone: "network",
      }),
      gutterLabel({
        id: "lbl-r2-fib",
        target: { x: 2.6, y: -1.1, z: 1.73 },
        side: "top",
        distance: 40,
        text: "FIB /24 · TTL 63→62",
        tone: "network",
      }),
      // Gouttière basse sous le tunnel WAN
      gutterLabel({
        id: "lbl-wan-frag",
        target: { x: 1.05, y: -0.25, z: 0.6 },
        side: "bottom",
        distance: 46,
        text: "MF=1 (Offset ×8 o) / DF=1 PMTUD",
        tone: "packet",
      }),
      // Gouttière droite (écart vertical > 80 px)
      gutterLabel({
        id: "lbl-b-deliver",
        target: { x: 6.7, y: -2.7, z: 1.1 },
        side: "right",
        distance: 98,
        offsetY: -18,
        text: "Dst IP OK → Proto 6 (TCP)",
        tone: "ok",
      }),
      gutterLabel({
        id: "lbl-b-net",
        target: { x: 7.1, y: -1.8, z: 0.14 },
        side: "right",
        distance: 98,
        offsetY: 22,
        text: "Sous-réseau 203.0.113.0/24",
        tone: "hardware",
      }),
    ],
  },

  // =========================================================================
  // 2.8 — COUCHE 2 · LIAISON (ARP, Ethernet II, Switch Table CAM, VLAN & FCS)
  // =========================================================================
  "p2-8": {
    title: "Couche 2 — Résolution ARP, commutation Switch CAM et trame 802.1Q",
    description:
      "Segment local Ethernet reliant l'Hôte A (Port 1), un Hôte voisin C (Port 2) et la Passerelle R1 (Port 24 Trunk 802.1Q) autour d'un Switch L2.",
    width: 840,
    height: 440,
    paddingX: 68,
    paddingY: 38,
    maxScale: 29,
    lockCameraToFullBounds: true,
    legend: [
      { label: "trame Ethernet II unicast", tone: "request" },
      { label: "ARP Broadcast (ff:ff:..)", tone: "control" },
      { label: "ARP Reply / FCS valide", tone: "response" },
    ],
    platforms: [
      {
        id: "nic-a-base",
        x: -4.4,
        y: 1.0,
        z: 0,
        dx: 2.5,
        dy: 2.5,
        dz: 0.26,
        tone: "hardware",
      },
      {
        id: "sw-base",
        x: -0.9,
        y: -1.2,
        z: 0,
        dx: 2.4,
        dy: 2.4,
        dz: 0.28,
        tone: "hardware",
      },
      {
        id: "host-c-base",
        x: 3.4,
        y: 1.3,
        z: 0,
        dx: 2.2,
        dy: 2.2,
        dz: 0.24,
        tone: "hardware",
        dashed: true,
      },
      {
        id: "gw-base",
        x: 2.4,
        y: -3.6,
        z: 0,
        dx: 2.5,
        dy: 2.5,
        dz: 0.26,
        tone: "hardware",
      },
    ],
    cubes: [
      {
        id: "host-a",
        x: -4.0,
        y: 1.4,
        z: 0.28,
        dx: 1.7,
        dy: 1.7,
        dz: 1.35,
        tone: "vm",
        label: "Hôte A",
        sublabel: "52:54:00:a1:10:0a",
        badge: "Port 1 · VLAN 10",
        shadowDropZ: 0.26,
      },
      {
        id: "switch-l2",
        x: -0.6,
        y: -0.9,
        z: 0.3,
        dx: 1.8,
        dy: 1.8,
        dz: 1.5,
        tone: "network",
        label: "Switch L2",
        sublabel: "ASIC · Table CAM",
        badge: "802.1Q",
        shadowDropZ: 0.28,
      },
      {
        id: "host-c",
        x: 3.65,
        y: 1.55,
        z: 0.26,
        dx: 1.65,
        dy: 1.65,
        dz: 1.15,
        tone: "container",
        label: "Hôte C",
        sublabel: "52:54:00:c3:25:0c",
        badge: "Port 2 · VLAN 10",
        shadowDropZ: 0.24,
      },
      {
        id: "gw-r1",
        x: 2.8,
        y: -3.2,
        z: 0.28,
        dx: 1.75,
        dy: 1.75,
        dz: 1.4,
        tone: "ok",
        label: "Passerelle R1",
        sublabel: "00:1a:2b:3c:4d:01",
        badge: "Port 24 · Trunk",
        shadowDropZ: 0.26,
      },
    ],
    anchors: {
      "port-nic-a": { x: -2.3, y: 2.15, z: 1.0 },
      "port-sw-p1": { x: -0.6, y: 0.15, z: 1.05 },
      "port-sw-p2": { x: 1.2, y: 0.45, z: 0.95 },
      "port-sw-p24": { x: 1.2, y: -0.65, z: 1.05 },
      "port-nic-c": { x: 3.65, y: 2.2, z: 0.85 },
      "port-nic-gw": { x: 2.8, y: -2.25, z: 1.0 },
    },
    links: [
      {
        id: "link-a-sw",
        from: "port-nic-a",
        to: "port-sw-p1",
        bidirectional: true,
        label: "Access P1",
      },
      {
        id: "link-sw-c",
        from: "port-sw-p2",
        to: "port-nic-c",
        dashed: true,
        label: "Access P2",
      },
      {
        id: "link-sw-gw",
        from: "port-sw-p24",
        to: "port-nic-gw",
        bidirectional: true,
        label: "Trunk 802.1Q",
      },
    ],
    packetRoutes: {
      "port-nic-a->port-nic-gw": [
        { x: -0.6, y: 0.15, z: 1.05 },
        { x: 1.2, y: -0.65, z: 1.05 },
      ],
      "port-nic-gw->port-nic-a": [
        { x: 1.2, y: -0.65, z: 1.05 },
        { x: -0.6, y: 0.15, z: 1.05 },
      ],
    },
    labels: [
      // Gouttière gauche (écart vertical > 70 px)
      gutterLabel({
        id: "lbl-arp-cache",
        target: { x: -4.0, y: 2.1, z: 1.1 },
        side: "left",
        distance: 98,
        offsetY: -18,
        text: "Cache ARP : .1.1 → MAC_R1",
        tone: "vm",
      }),
      gutterLabel({
        id: "lbl-fcs-tx",
        target: { x: -4.4, y: 3.1, z: 0.14 },
        side: "left",
        distance: 98,
        offsetY: 22,
        text: "NIC A · Ajout FCS (CRC-32)",
        tone: "hardware",
      }),
      // Sommet libre du Switch L2
      gutterLabel({
        id: "lbl-cam-table",
        target: { x: 0.3, y: 0.0, z: 1.8 },
        side: "top",
        distance: 40,
        text: "CAM : P1=MAC_A · P24=MAC_R1",
        tone: "network",
      }),
      // Gouttière basse sous Hôte C
      gutterLabel({
        id: "lbl-host-c-flood",
        target: { x: 4.5, y: 3.5, z: 0.2 },
        side: "bottom",
        distance: 30,
        text: "Flood ARP reçu · Unicast filtré",
        tone: "container",
      }),
      // Gouttière droite (écart vertical > 80 px)
      gutterLabel({
        id: "lbl-vlan-tag",
        target: { x: 4.55, y: -2.4, z: 1.15 },
        side: "right",
        distance: 98,
        offsetY: -18,
        text: "802.1Q : TPID 0x8100 · VID 10",
        tone: "network",
      }),
      gutterLabel({
        id: "lbl-fcs-rx",
        target: { x: 4.9, y: -1.4, z: 0.18 },
        side: "right",
        distance: 98,
        offsetY: 22,
        text: "CRC-32 OK → EtherType 0x0800",
        tone: "ok",
      }),
    ],
  },

  // =========================================================================
  // 2.9 — COUCHE 1 · PHYSIQUE (PHY SerDes, Cuivre/Fibre/Radio & Oscilloscope)
  // =========================================================================
  "p2-9": {
    title: "Couche 1 — Codage en ligne, médiums physiques et verrouillage PLL",
    description:
      "Chaîne de transmission matérielle PHY TX → Cuivre / Fibre / Radio → PHY RX accompagnée d'un cartouche oscilloscope SVG dynamique.",
    width: 840,
    height: 455,
    paddingX: 66,
    paddingY: 34,
    maxScale: 28,
    lockCameraToFullBounds: true,
    legend: [
      { label: "flux série émis (TX)", tone: "request" },
      { label: "porteuse optique / RF", tone: "control" },
      { label: "propagation (~200 000 km/s)", tone: "encap" },
      { label: "octets décodés → MAC", tone: "response" },
    ],
    platforms: [
      // Carte réseau Émettrice (gauche)
      {
        id: "tx-board",
        x: -4.2,
        y: -0.9,
        z: 0,
        dx: 2.6,
        dy: 2.6,
        dz: 0.26,
        tone: "hardware",
      },
      // Trois canaux physiques parallèles au centre-arrière
      {
        id: "med-copper",
        x: -0.8,
        y: -2.0,
        z: 0.35,
        dx: 1.9,
        dy: 0.7,
        dz: 0.32,
        tone: "network",
        elevateOnActive: true,
      },
      {
        id: "med-fiber",
        x: -0.3,
        y: -1.2,
        z: 0.35,
        dx: 1.9,
        dy: 0.7,
        dz: 0.32,
        tone: "vm",
        elevateOnActive: true,
      },
      {
        id: "med-radio",
        x: 0.2,
        y: -0.4,
        z: 0.35,
        dx: 1.9,
        dy: 0.7,
        dz: 0.32,
        tone: "ok",
        dashed: true,
        elevateOnActive: true,
      },
      // Carte réseau Réceptrice (droite)
      {
        id: "rx-board",
        x: 2.1,
        y: -4.4,
        z: 0,
        dx: 2.6,
        dy: 2.6,
        dz: 0.26,
        tone: "hardware",
      },
      // Socle de cadrage inférieur réservant l'espace du cartouche d'onde SVG
      {
        id: "osc-pad",
        x: 1.0,
        y: 2.0,
        z: 0,
        dx: 3.4,
        dy: 3.1,
        dz: 0.08,
        tone: "hardware",
        dashed: true,
      },
    ],
    cubes: [
      {
        id: "mac-tx",
        x: -3.95,
        y: -0.65,
        z: 0.28,
        dx: 1.15,
        dy: 1.15,
        dz: 1.05,
        tone: "vm",
        label: "MAC L2",
        sublabel: "Trame TX",
        shadowDropZ: 0.26,
      },
      {
        id: "phy-tx",
        x: -2.95,
        y: 0.35,
        z: 0.28,
        dx: 1.2,
        dy: 1.2,
        dz: 1.28,
        tone: "network",
        label: "PHY SerDes",
        sublabel: "Codage ligne",
        badge: "TX",
        shadowDropZ: 0.26,
      },
      {
        id: "phy-rx",
        x: 2.35,
        y: -3.05,
        z: 0.28,
        dx: 1.2,
        dy: 1.2,
        dz: 1.28,
        tone: "ok",
        label: "PHY + PLL",
        sublabel: "ADC · Horloge",
        badge: "RX",
        shadowDropZ: 0.26,
      },
      {
        id: "mac-rx",
        x: 3.35,
        y: -4.15,
        z: 0.28,
        dx: 1.15,
        dy: 1.15,
        dz: 1.05,
        tone: "vm",
        label: "MAC L2",
        sublabel: "Octets RX",
        shadowDropZ: 0.26,
      },
    ],
    anchors: {
      "port-mac-tx": { x: -3.1, y: 0.15, z: 0.88 },
      "port-phy-tx-in": { x: -2.75, y: 0.45, z: 0.92 },
      "port-phy-tx": { x: -1.75, y: 0.85, z: 0.92 },
      "port-copper-mid": { x: 0.15, y: -1.65, z: 0.67 },
      "port-fiber-mid": { x: 0.65, y: -0.85, z: 0.67 },
      "port-radio-mid": { x: 1.15, y: -0.05, z: 0.67 },
      "port-phy-rx": { x: 2.35, y: -2.4, z: 0.92 },
      "port-phy-rx-out": { x: 3.25, y: -2.95, z: 0.92 },
      "port-mac-rx": { x: 3.65, y: -3.35, z: 0.88 },
    },
    links: [
      {
        id: "link-mac-phy-tx",
        from: "port-mac-tx",
        to: "port-phy-tx-in",
      },
      {
        id: "link-tx-copper",
        from: "port-phy-tx",
        to: { x: -0.8, y: -1.65, z: 0.55 },
        label: "Cuivre",
      },
      {
        id: "link-copper-rx",
        from: { x: 1.1, y: -1.65, z: 0.55 },
        to: "port-phy-rx",
      },
      {
        id: "link-tx-fiber",
        from: "port-phy-tx",
        to: { x: -0.3, y: -0.85, z: 0.55 },
        label: "Fibre",
      },
      {
        id: "link-fiber-rx",
        from: { x: 1.6, y: -0.85, z: 0.55 },
        to: "port-phy-rx",
      },
      {
        id: "link-tx-radio",
        from: "port-phy-tx",
        to: { x: 0.2, y: -0.05, z: 0.55 },
        dashed: true,
        label: "Wi-Fi RF",
      },
      {
        id: "link-radio-rx",
        from: { x: 2.1, y: -0.05, z: 0.55 },
        to: "port-phy-rx",
        dashed: true,
      },
      {
        id: "link-phy-mac-rx",
        from: "port-phy-rx-out",
        to: "port-mac-rx",
      },
    ],
    packetRoutes: {
      "port-phy-tx->port-phy-rx": [{ x: 0.65, y: -0.85, z: 0.67 }],
    },
    labels: [
      // Gouttière gauche (écart vertical > 64 px)
      gutterLabel({
        id: "lbl-sfd-tx",
        target: { x: -3.95, y: 0.1, z: 1.0 },
        side: "left",
        distance: 98,
        offsetY: -22,
        text: "Préambule 7 o + SFD 1 o",
        tone: "network",
      }),
      gutterLabel({
        id: "lbl-line-code",
        target: { x: -4.2, y: 1.4, z: 0.2 },
        side: "left",
        distance: 98,
        offsetY: 22,
        text: "Manchester · 8b/10b · PAM-4",
        tone: "vm",
      }),
      // Gouttière haute au-dessus du canal cuivre (non surmonté)
      gutterLabel({
        id: "lbl-prop-delay",
        target: { x: 0.15, y: -1.8, z: 0.67 },
        side: "top",
        distance: 36,
        text: "v ≈ 200 000 km/s (5 µs/km) · SNR",
      }),
      // Gouttière droite (écart vertical > 68 px)
      gutterLabel({
        id: "lbl-l2-handoff",
        target: { x: 4.5, y: -3.6, z: 1.05 },
        side: "right",
        distance: 98,
        offsetY: -22,
        text: "Octets → Contrôleur MAC L2",
        tone: "vm",
      }),
      gutterLabel({
        id: "lbl-pll-rx",
        target: { x: 4.7, y: -2.0, z: 0.25 },
        side: "right",
        distance: 98,
        offsetY: 22,
        text: "PLL verrouillée · SFD retiré",
        tone: "ok",
      }),
    ],
    extraSvg: ({ stepIndex }) => (
      <PhysicalWaveformCartouche stepIndex={stepIndex} />
    ),
  },

  // =========================================================================
  // 2.10 — RÉCAPITULATIF GÉNÉRAL ANIMÉ DES 7 COUCHES OSI (osi-l7 → osi-l1)
  // =========================================================================
  "p2-10": {
    title: "Tour isométrique complète des 7 couches du modèle OSI",
    description:
      "Empilement vertical éclaté des couches 1 à 7 synchronisé avec le tableau synoptique : chaque tranche possède son ticket en gouttière latérale alternée sans obstruction verticale.",
    width: 840,
    height: 460,
    paddingX: 72,
    paddingY: 34,
    maxScale: 31,
    lockCameraToFullBounds: true,
    legend: [
      { label: "encapsulation (descente)", tone: "encap" },
      { label: "PDU données / segment / paquet", tone: "request" },
      { label: "trame / session contrôle", tone: "control" },
      { label: "émission sur médium physique", tone: "response" },
    ],
    platforms: [
      {
        id: "tower-base",
        x: -1.55,
        y: -1.55,
        z: 0,
        dx: 3.1,
        dy: 3.1,
        dz: 0.24,
        tone: "hardware",
      },
    ],
    cubes: [
      {
        id: "osi-l1",
        x: -1.1,
        y: -1.1,
        z: 0.28,
        dx: 2.2,
        dy: 2.2,
        dz: 0.44,
        tone: "hardware",
        elevateOnActive: true,
        shadowDropZ: 0.24,
      },
      {
        id: "osi-l2",
        x: -1.1,
        y: -1.1,
        z: 0.86,
        dx: 2.2,
        dy: 2.2,
        dz: 0.44,
        tone: "network",
        elevateOnActive: true,
      },
      {
        id: "osi-l3",
        x: -1.1,
        y: -1.1,
        z: 1.44,
        dx: 2.2,
        dy: 2.2,
        dz: 0.44,
        tone: "vm",
        elevateOnActive: true,
      },
      {
        id: "osi-l4",
        x: -1.1,
        y: -1.1,
        z: 2.02,
        dx: 2.2,
        dy: 2.2,
        dz: 0.44,
        tone: "packet",
        elevateOnActive: true,
      },
      {
        id: "osi-l5",
        x: -1.1,
        y: -1.1,
        z: 2.6,
        dx: 2.2,
        dy: 2.2,
        dz: 0.44,
        tone: "container",
        elevateOnActive: true,
      },
      {
        id: "osi-l6",
        x: -1.1,
        y: -1.1,
        z: 3.18,
        dx: 2.2,
        dy: 2.2,
        dz: 0.44,
        tone: "hypervisor",
        elevateOnActive: true,
      },
      // Seul le cube terminal supérieur (non surmonté) porte un libellé de face haute
      {
        id: "osi-l7",
        x: -1.1,
        y: -1.1,
        z: 3.76,
        dx: 2.2,
        dy: 2.2,
        dz: 0.48,
        tone: "ok",
        label: "L7 · Application",
        sublabel: "Sommet pile OSI",
        elevateOnActive: true,
      },
    ],
    anchors: {
      "wire-out": { x: 2.5, y: 1.25, z: 0.42 },
    },
    links: [
      {
        id: "link-wire",
        from: { x: 1.1, y: 0.25, z: 0.48 },
        to: "wire-out",
        label: "Médium L1",
      },
    ],
    labels: [
      // Couloir gauche : couches impaires 7, 5, 3, 1 (~44–46 px d'écart vertical entre voisines)
      gutterLabel({
        id: "osi-l7",
        target: { x: -1.1, y: 1.1, z: 4.0 },
        side: "left",
        distance: 132,
        offsetY: -10,
        prefix: "L7",
        text: "Application · Données · HTTP/DNS",
        tone: "ok",
      }),
      gutterLabel({
        id: "osi-l5",
        target: { x: -1.1, y: 1.1, z: 2.82 },
        side: "left",
        distance: 132,
        offsetY: -2,
        prefix: "L5",
        text: "Session · Dialogue · RPC/TLS",
        tone: "container",
      }),
      gutterLabel({
        id: "osi-l3",
        target: { x: -1.1, y: 1.1, z: 1.66 },
        side: "left",
        distance: 132,
        offsetY: 4,
        prefix: "L3",
        text: "Réseau · Paquet · IPv4/IPv6",
        tone: "vm",
      }),
      gutterLabel({
        id: "osi-l1",
        target: { x: -1.1, y: 1.1, z: 0.5 },
        side: "left",
        distance: 132,
        offsetY: 12,
        prefix: "L1",
        text: "Physique · Bits · Fibre/RJ45",
        tone: "hardware",
      }),

      // Couloir droit : couches paires 6, 4, 2 (~45 px d'écart vertical entre voisines)
      gutterLabel({
        id: "osi-l6",
        target: { x: 1.1, y: -1.1, z: 3.4 },
        side: "right",
        distance: 132,
        offsetY: -8,
        prefix: "L6",
        text: "Présentation · TLS 1.3 · UTF-8",
        tone: "hypervisor",
      }),
      gutterLabel({
        id: "osi-l4",
        target: { x: 1.1, y: -1.1, z: 2.24 },
        side: "right",
        distance: 132,
        offsetY: 0,
        prefix: "L4",
        text: "Transport · Segment · TCP/UDP",
        tone: "packet",
      }),
      gutterLabel({
        id: "osi-l2",
        target: { x: 1.1, y: -1.1, z: 1.08 },
        side: "right",
        distance: 132,
        offsetY: 8,
        prefix: "L2",
        text: "Liaison · Trame · Ethernet/ARP",
        tone: "network",
      }),
    ],
  },
};
