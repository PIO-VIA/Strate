"use client";

import React from "react";
import type { Step } from "@/content/types";

type OsiRow = {
  layer: number;
  id: string;
  name: string;
  pdu: string;
  addressing: string;
  devices: string;
  protocols: string[];
  role: string;
};

const OSI_ROWS: OsiRow[] = [
  {
    layer: 7,
    id: "osi-l7",
    name: "Application",
    pdu: "Données (Message)",
    addressing: "URI / URL, noms de domaine (FQDN)",
    devices: "Hôtes, Reverse Proxy L7, WAF, Load Balancer ALB",
    protocols: ["HTTP/1.1", "HTTP/2", "HTTP/3", "DNS", "SSH", "SMTP"],
    role: "Interface directe avec les processus applicatifs et sémantique métier.",
  },
  {
    layer: 6,
    id: "osi-l6",
    name: "Présentation",
    pdu: "Données formatées",
    addressing: "Types MIME, identifiants de suites cryptographiques",
    devices: "Passerelles TLS / Terminaison SSL, Hôtes",
    protocols: ["TLS 1.3", "UTF-8", "JSON", "Protobuf", "gzip / Brotli"],
    role: "Encodage, sérialisation, compression sans perte et chiffrement AEAD.",
  },
  {
    layer: 5,
    id: "osi-l5",
    name: "Session",
    pdu: "Données de session",
    addressing: "Session ID, PSK Ticket TLS, RPC Handle",
    devices: "Hôtes, Courtiers de session",
    protocols: ["TLS Session", "NetBIOS", "RPC", "SOCKS5"],
    role: "Ouverture, maintien, reprise rapide et fermeture ordonnée du dialogue.",
  },
  {
    layer: 4,
    id: "osi-l4",
    name: "Transport",
    pdu: "Segment (TCP) / Datagramme (UDP)",
    addressing: "Ports source et destination (16 bits : 0–65535)",
    devices: "Pare-feu stateful, Load Balancer L4 (NLB), NAT",
    protocols: ["TCP", "UDP", "QUIC", "SCTP"],
    role: "Multiplexage des processus, fiabilité (Seq/ACK), contrôle de flux et congestion.",
  },
  {
    layer: 3,
    id: "osi-l3",
    name: "Réseau",
    pdu: "Paquet",
    addressing: "Adresses logiques IPv4 (32 bits) / IPv6 (128 bits)",
    devices: "Routeurs, Switchs L3, Passerelles VPC / NAT",
    protocols: ["IPv4", "IPv6", "ICMP", "OSPF", "BGP", "IPsec"],
    role: "Routage inter-réseaux de bout en bout (masque CIDR, next hop, TTL).",
  },
  {
    layer: 2,
    id: "osi-l2",
    name: "Liaison de données",
    pdu: "Trame (Frame)",
    addressing: "Adresses physiques MAC (48 bits) + VID VLAN (12 bits)",
    devices: "Switchs L2, Bridges Linux (br0, OVS), Cartes vNIC / pNIC",
    protocols: ["Ethernet II", "IEEE 802.1Q", "ARP", "Wi-Fi 802.11", "STP"],
    role: "Transfert local sur un même lien, détection d'erreurs FCS/CRC-32 et VLAN.",
  },
  {
    layer: 1,
    id: "osi-l1",
    name: "Physique",
    pdu: "Bits / Symboles",
    addressing: "Aucun adressage logique (ports physiques, longueurs d'onde)",
    devices: "Câbles RJ45, Fibre optique, Transceivers SFP+, Hubs, Antennes",
    protocols: ["1000BASE-T", "10GBASE-SR", "PAM-4", "NRZ", "OFDM"],
    role: "Conversion des bits en signaux électriques, optiques ou radio sur le médium.",
  },
];

export function OsiRecapTable({
  step,
  onSelectStepForLayer,
}: {
  step: Step;
  onSelectStepForLayer?: (layer: number) => void;
}) {
  const activeSet = new Set(step.active);

  return (
    <section
      aria-label="Tableau récapitulatif animé du modèle OSI"
      className="card-editorial overflow-hidden"
    >
      <div className="border-b border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--fg)]">
            Référence synoptique — Les 7 couches du modèle OSI
          </h3>
          <p className="text-xs text-[var(--fg-muted)]">
            Cliquez sur une ligne ou avancez dans les étapes pour illuminer la couche correspondante.
          </p>
        </div>
        <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--fg-muted)]">
          ISO/IEC 7498-1
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg)]/40 font-mono text-[10.5px] uppercase tracking-wider text-[var(--fg-muted)]">
              <th className="py-2.5 pl-4 pr-2">Couche</th>
              <th className="px-2.5 py-2.5">PDU</th>
              <th className="px-2.5 py-2.5">Adressage</th>
              <th className="px-2.5 py-2.5">Équipements clés</th>
              <th className="py-2.5 pl-2.5 pr-4">Protocoles</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {OSI_ROWS.map((row) => {
              const isHighlighted =
                activeSet.has(row.id) ||
                activeSet.has(`l${row.layer}`) ||
                step.headers?.some((h) => h.layer === row.layer);

              return (
                <tr
                  key={row.layer}
                  onClick={() => onSelectStepForLayer?.(row.layer)}
                  className={`transition-colors ${
                    onSelectStepForLayer ? "cursor-pointer" : ""
                  } ${
                    isHighlighted
                      ? "bg-[var(--accent-soft)]/80 text-[var(--fg)]"
                      : "hover:bg-[var(--bg)]/70 text-[var(--fg-muted)]"
                  }`}
                >
                  <td className="py-2.5 pl-4 pr-2 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                          isHighlighted
                            ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                        }`}
                      >
                        {row.layer}
                      </span>
                      <div>
                        <p className="font-mono font-bold text-[var(--fg)]">
                          {row.name}
                        </p>
                        <p className="hidden md:block text-[10.5px] text-[var(--fg-muted)] max-w-[210px] truncate">
                          {row.role}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5 font-mono font-semibold text-[var(--fg)] whitespace-nowrap">
                    {row.pdu}
                  </td>
                  <td className="px-2.5 py-2.5 leading-snug">
                    {row.addressing}
                  </td>
                  <td className="px-2.5 py-2.5 leading-snug">{row.devices}</td>
                  <td className="py-2.5 pl-2.5 pr-4">
                    <div className="flex flex-wrap gap-1">
                      {row.protocols.map((proto) => (
                        <span
                          key={proto}
                          className="rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg)]"
                        >
                          {proto}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

