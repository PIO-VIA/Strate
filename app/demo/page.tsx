import type { Metadata } from "next";
import { PrimitivesDemo } from "@/components/scenes/PrimitivesDemo";

export const metadata: Metadata = {
  title: "Démo des primitives isométriques — Cloud Learn",
  description:
    "Banc d'essai interactif des primitives SVG isométriques (IsoCube, IsoPlatform, IsoLabel, Link, Packet).",
};

export default function DemoPage() {
  return <PrimitivesDemo />;
}

