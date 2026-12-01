import type { IsoTone } from "@/lib/iso";
import type { PacketTone } from "@/components/iso";

export type StepHeader = {
  /** Numéro de couche OSI (1 à 7), ou 0 pour en-tête d'encapsulation externe / matériel */
  layer: number;
  /** Nom explicite du protocole ou de l'en-tête (ex: "Ethernet II", "IPv4", "TCP", "VXLAN") */
  name?: string;
  /** Champs réels de l'en-tête dans leur ordre protocolaire exact */
  fields: string[];
  /** Indique si l'en-tête vient d'être ajouté, inspecté/modifié ou retiré à cette étape */
  state?: "added" | "active" | "modified" | "removed";
};

export type StepMetric = {
  label: string;
  value: string;
  tone?: IsoTone;
};

export type StepPacket = {
  from: string;
  to: string;
  label: string;
  tone?: PacketTone;
  shape?: "dot" | "cube";
  labelOffset?: { x?: number; y?: number };
};

export type Step = {
  id: string;
  title: string;
  badge?: string;
  description: string;
  tip?: string;
  operations?: string[];
  active: string[];
  packet?: StepPacket;
  headers?: StepHeader[];
  metrics?: StepMetric[];
};

export type PartSlug =
  | "virtualisation"
  | "reseau-osi"
  | "reseau-virtuel"
  | "cloud";

export type Lesson = {
  slug: string;
  number: string; // ex: "1.1", "2.2"
  title: string;
  subtitle: string;
  durationMinutes: number;
  level: "Fondamental" | "Intermédiaire" | "Avancé";
  osiFocus?: string; // ex: "Couches 1 → 7", "Couche 4 · Transport"
  sceneKey: string;
  objectives: string[];
  /** Durée par défaut d'une étape en lecture automatique (ms) */
  stepDurationMs?: number;
  steps: Step[];
};

export type CoursePart = {
  slug: PartSlug;
  number: string; // "01", "02", "03", "04"
  title: string;
  shortTitle: string;
  description: string;
  tone: IsoTone;
  lessons: Lesson[];
};

