import type { SceneBlueprint } from "@/components/iso/SceneRenderer";
import { part1SceneBlueprints } from "./part1-scenes";
import { part2SceneBlueprints } from "./part2-scenes";
import { part3SceneBlueprints } from "./part3-scenes";
import { part4SceneBlueprints } from "./part4-scenes";

export const ALL_SCENE_BLUEPRINTS: Record<string, SceneBlueprint> = {
  ...part1SceneBlueprints,
  ...part2SceneBlueprints,
  ...part3SceneBlueprints,
  ...part4SceneBlueprints,
};

