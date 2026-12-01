import type { CoursePart } from "./types";
import { part2aLessons } from "./part2a-osi-upper";
import { part2bLessons } from "./part2b-osi-lower";

export const part2ReseauOsi: CoursePart = {
  slug: "reseau-osi",
  number: "02",
  title: "Le réseau et le modèle OSI",
  shortTitle: "Réseau & OSI",
  description:
    "Du besoin d'interopérabilité en couches jusqu'à l'inspection bit par bit de l'encapsulation HTTPS (HTTP, TLS, Session, TCP/UDP, IPv4, Ethernet/ARP/VLAN et signaux physiques).",
  tone: "network",
  lessons: [...part2aLessons, ...part2bLessons],
};

