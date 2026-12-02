import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ALL_PARTS,
  findPartAndLesson,
  getAdjacentLessons,
  getAllLessonParams,
} from "@/content";
import { LessonViewClient } from "@/components/lesson/LessonViewClient";

export function generateStaticParams() {
  return getAllLessonParams();
}

export async function generateMetadata(
  props: PageProps<"/[part]/[lesson]">
): Promise<Metadata> {
  const { part, lesson } = await props.params;
  const found = findPartAndLesson(part, lesson);
  if (!found) {
    return {
      title: "Leçon introuvable",
    };
  }
  return {
    title: `${found.lesson.number} ${found.lesson.title} — ${found.part.shortTitle}`,
    description: found.lesson.subtitle,
  };
}

function LessonShellFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] font-mono text-xs text-[var(--fg-muted)]">
      Chargement de la leçon…
    </div>
  );
}

async function LessonContent({
  params,
}: {
  params: PageProps<"/[part]/[lesson]">["params"];
}) {
  const { part: partSlug, lesson: lessonSlug } = await params;
  const found = findPartAndLesson(partSlug, lessonSlug);

  if (!found) {
    notFound();
  }

  const { prevLesson, nextLesson } = getAdjacentLessons(partSlug, lessonSlug);

  return (
    <LessonViewClient
      parts={ALL_PARTS}
      part={found.part}
      lesson={found.lesson}
      lessonIndexInPart={found.lessonIndexInPart}
      prevLesson={prevLesson}
      nextLesson={nextLesson}
    />
  );
}

export default function LessonPage(props: PageProps<"/[part]/[lesson]">) {
  return (
    <Suspense fallback={<LessonShellFallback />}>
      <LessonContent params={props.params} />
    </Suspense>
  );
}
