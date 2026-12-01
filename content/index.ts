import type { CoursePart, Lesson } from "./types";
import { part1Virtualisation } from "./part1-virtualisation";
import { part2ReseauOsi } from "./part2-reseau-osi";
import { part3ReseauVirtuel } from "./part3-reseau-virtuel";
import { part4Cloud } from "./part4-cloud";
import type { AdjacentLessonLink } from "@/components/lesson/LessonPlayer";

export const ALL_PARTS: CoursePart[] = [
  part1Virtualisation,
  part2ReseauOsi,
  part3ReseauVirtuel,
  part4Cloud,
];

export function findPartAndLesson(
  partSlug: string,
  lessonSlug: string
): {
  part: CoursePart;
  lesson: Lesson;
  lessonIndexInPart: number;
} | null {
  const part = ALL_PARTS.find((p) => p.slug === partSlug);
  if (!part) {
    return null;
  }
  const lessonIndexInPart = part.lessons.findIndex((l) => l.slug === lessonSlug);
  if (lessonIndexInPart === -1) {
    return null;
  }
  return {
    part,
    lesson: part.lessons[lessonIndexInPart],
    lessonIndexInPart,
  };
}

export function getAdjacentLessons(
  partSlug: string,
  lessonSlug: string
): {
  prevLesson: AdjacentLessonLink | null;
  nextLesson: AdjacentLessonLink | null;
} {
  const flat: AdjacentLessonLink[] = [];
  for (const p of ALL_PARTS) {
    for (const l of p.lessons) {
      flat.push({
        partSlug: p.slug,
        lessonSlug: l.slug,
        number: l.number,
        title: l.title,
      });
    }
  }

  const idx = flat.findIndex(
    (item) => item.partSlug === partSlug && item.lessonSlug === lessonSlug
  );
  if (idx === -1) {
    return { prevLesson: null, nextLesson: null };
  }

  return {
    prevLesson: idx > 0 ? flat[idx - 1] : null,
    nextLesson: idx < flat.length - 1 ? flat[idx + 1] : null,
  };
}

export function getAllLessonParams(): { part: string; lesson: string }[] {
  const params: { part: string; lesson: string }[] = [];
  for (const p of ALL_PARTS) {
    for (const l of p.lessons) {
      params.push({ part: p.slug, lesson: l.slug });
    }
  }
  return params;
}

