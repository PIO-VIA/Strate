"use client";

import React, { useState } from "react";
import NextLink from "next/link";
import type { CoursePart } from "@/content/types";
import { makeLessonKey, useCourseProgress } from "@/lib/progress";
import { TONE_VARS } from "@/lib/iso";

export type CourseSidebarProps = {
  parts: ReadonlyArray<CoursePart>;
  currentPartSlug: string;
  currentLessonSlug: string;
  onNavigate?: () => void;
};

export function CourseSidebar({
  parts,
  currentPartSlug,
  currentLessonSlug,
  onNavigate,
}: CourseSidebarProps) {
  const progress = useCourseProgress();
  const completedSet = new Set(progress.completed);

  const [openParts, setOpenParts] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const p of parts) {
      initial[p.slug] = p.slug === currentPartSlug;
    }
    return initial;
  });

  const totalLessons = parts.reduce((acc, p) => acc + p.lessons.length, 0);
  const completedCount = parts.reduce(
    (acc, p) =>
      acc +
      p.lessons.filter((l) => completedSet.has(makeLessonKey(p.slug, l.slug)))
        .length,
    0
  );
  const pct =
    totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const togglePart = (slug: string) => {
    setOpenParts((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  return (
    <aside
      aria-label="Sommaire du cours"
      className="flex h-full flex-col justify-between bg-[var(--bg)]/80"
    >
      <div className="overflow-y-auto px-3 py-4">
        <div className="mb-3 flex items-center justify-between px-2">
          <NextLink
            href="/"
            onClick={onNavigate}
            className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[var(--fg)] hover:underline"
          >
            <span>▤ Sommaire</span>
          </NextLink>
          <span className="font-mono text-[11px] text-[var(--fg-muted)]">
            {totalLessons} leçons
          </span>
        </div>

        <nav className="space-y-1.5">
          {parts.map((part) => {
            const isOpen = openParts[part.slug] ?? part.slug === currentPartSlug;
            const partDone = part.lessons.filter((l) =>
              completedSet.has(makeLessonKey(part.slug, l.slug))
            ).length;

            return (
              <div key={part.slug} className="rounded-xl">
                <button
                  type="button"
                  onClick={() => togglePart(part.slug)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-[var(--bg-muted)]/70 cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                      {isOpen ? "▾" : "▸"}
                    </span>
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 shrink-0 rounded-sm border border-[var(--iso-stroke)]"
                      style={{ backgroundColor: TONE_VARS[part.tone].left }}
                    />
                    <span className="truncate font-mono text-xs font-bold text-[var(--fg)]">
                      {part.number}. {part.shortTitle}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] text-[var(--fg-muted)]">
                    {partDone}/{part.lessons.length}
                  </span>
                </button>

                {isOpen && (
                  <ul className="mt-1 space-y-1 pl-4 pr-1 pb-1">
                    {part.lessons.map((lesson) => {
                      const isCurrent =
                        part.slug === currentPartSlug &&
                        lesson.slug === currentLessonSlug;
                      const isDone = completedSet.has(
                        makeLessonKey(part.slug, lesson.slug)
                      );

                      return (
                        <li key={lesson.slug}>
                          <NextLink
                            href={`/${part.slug}/${lesson.slug}`}
                            onClick={onNavigate}
                            aria-current={isCurrent ? "page" : undefined}
                            className={`flex items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-all ${
                              isCurrent
                                ? "btn-tactile bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                                : "text-[var(--fg-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--fg)]"
                            }`}
                          >
                            <span className="leading-snug">
                              <span className="font-mono text-[10.5px] opacity-80 mr-1.5">
                                {lesson.number}
                              </span>
                              {lesson.title}
                            </span>
                            {isDone && (
                              <span
                                title="Leçon terminée"
                                aria-label="Terminée"
                                className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                                  isCurrent
                                    ? "bg-[var(--bg-elevated)] text-[var(--fg)]"
                                    : "bg-[var(--accent-soft)] text-[var(--accent-fg)]"
                                }`}
                              >
                                ✓
                              </span>
                            )}
                          </NextLink>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Jauge de progression globale fixe en bas */}
      <div className="border-t border-[var(--border)] bg-[var(--bg-elevated)] p-3.5">
        <div className="flex items-center justify-between font-mono text-[11px]">
          <span className="font-bold uppercase tracking-wider text-[var(--fg)]">
            Progression
          </span>
          <span className="font-semibold text-[var(--fg-muted)]">
            {completedCount} / {totalLessons} ({pct} %)
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </aside>
  );
}

