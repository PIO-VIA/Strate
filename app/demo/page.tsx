import type { Metadata } from "next";
import { PrimitivesDemo } from "@/components/scenes/PrimitivesDemo";

export const metadata: Metadata = {
  title: "Labo Primitives isométriques",
  description:
    "Banc d'essai interactif des primitives SVG isométriques de Strate (IsoCube, IsoPlatform, IsoLabel, Link, Packet).",
};

export default function DemoPage() {
  return <PrimitivesDemo />;
}

