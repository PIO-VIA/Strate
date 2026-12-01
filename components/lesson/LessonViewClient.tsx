"use client";

import React from "react";
import type { CoursePart, Lesson } from "@/content/types";
import {
  LessonPlayer,
  type AdjacentLessonLink,
} from "@/components/lesson/LessonPlayer";
import { SceneRenderer } from "@/components/iso/SceneRenderer";
import { ALL_SCENE_BLUEPRINTS } from "@/components/scenes/SceneRegistry";
import { OsiRecapTable } from "@/components/lesson/OsiRecapTable";
import { LazyHypervisorPanel } from "@/components/scenes/LazyHypervisorPanel";

export type LessonViewClientProps = {
  parts: ReadonlyArray<CoursePart>;
  part: CoursePart;
  lesson: Lesson;
  lessonIndexInPart: number;
  prevLesson: AdjacentLessonLink | null;
  nextLesson: AdjacentLessonLink | null;
};

export function LessonViewClient({
  parts,
  part,
  lesson,
  lessonIndexInPart,
  prevLesson,
  nextLesson,
}: LessonViewClientProps) {
  const blueprint = ALL_SCENE_BLUEPRINTS[lesson.sceneKey];

  return (
    <LessonPlayer
      parts={parts}
      part={part}
      lesson={lesson}
      lessonIndexInPart={lessonIndexInPart}
      prevLesson={prevLesson}
      nextLesson={nextLesson}
      renderScene={({ steps, stepIndex, topOverlay, topActions }) =>
        blueprint ? (
          <SceneRenderer
            blueprint={blueprint}
            steps={steps}
            stepIndex={stepIndex}
            topOverlay={topOverlay}
            topActions={topActions}
          />
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] font-mono text-xs text-[var(--fg-muted)]">
            Scène introuvable ({lesson.sceneKey})
          </div>
        )
      }
      renderBelowCanvas={({ step, setStepIndex }) => {
        if (lesson.sceneKey === "p1-2") {
          return <LazyHypervisorPanel />;
        }
        if (lesson.sceneKey === "p2-10") {
          return (
            <OsiRecapTable
              step={step}
              onSelectStepForLayer={(layer) => {
                const matchIdx = lesson.steps.findIndex(
                  (s) =>
                    s.active.includes(`osi-l${layer}`) ||
                    s.active.includes(`l${layer}`) ||
                    s.headers?.some((h) => h.layer === layer)
                );
                if (matchIdx !== -1) {
                  setStepIndex(matchIdx);
                }
              }}
            />
          );
        }
        return null;
      }}
    />
  );
}

