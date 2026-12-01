import type { SceneBlueprint } from "@/components/iso/SceneRenderer";
import { part2aSceneBlueprints } from "./part2a-scenes";
import { part2bSceneBlueprints } from "./part2b-scenes";

export const part2SceneBlueprints: Record<string, SceneBlueprint> = {
  ...part2aSceneBlueprints,
  ...part2bSceneBlueprints,
};

