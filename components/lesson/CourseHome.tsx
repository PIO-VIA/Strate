"use client";

import React, { useMemo, useState } from "react";
import NextLink from "next/link";
import type { CoursePart, Lesson } from "@/content/types";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  makeLessonKey,
  resetCourseProgress,
  useCourseProgress,
} from "@/lib/progress";
import { LessonMiniIso, PartMiniIso } from "./PartMiniIso";

function findNextIncomplete(
  parts: ReadonlyArray<CoursePart>,
  completedSet: ReadonlySet<string>
): { part: CoursePart; lesson: Lesson } {
  for (const p of parts) {
    for (const l of p.lessons) {
      if (!completedSet.has(makeLessonKey(p.slug, l.slug))) {
        return { part: p, lesson: l };
      }
    }
  }
  return { part: parts[0], lesson: parts[0].lessons[0] };
}

export function CourseHome({ parts }: { parts: ReadonlyArray<CoursePart> }) {
  const progress = useCourseProgress();
  const [query, setQuery] = useState("");

  const completedSet = useMemo(
    () => new Set(progress.completed),
    [progress.completed]
  );

  const totalLessons = useMemo(
    () => parts.reduce((acc, p) => acc + p.lessons.length, 0),
    [parts]
  );

  const totalMinutes = useMemo(
    () =>
      parts.reduce(
        (acc, p) =>
          acc + p.lessons.reduce((sum, l) => sum + l.durationMinutes, 0),
        0
      ),
    [parts]
  );

  const totalSteps = useMemo(
    () =>
      parts.reduce(
        (acc, p) => acc + p.lessons.reduce((sum, l) => sum + l.steps.length, 0),
        0
      ),
    [parts]
  );

  const completedCount = useMemo(
    () =>
      parts.reduce(
        (acc, p) =>
          acc +
          p.lessons.filter((l) => completedSet.has(makeLessonKey(p.slug, l.slug)))
            .length,
        0
      ),
    [parts, completedSet]
  );

  const pct =
    totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  // Prochaine leçon recommandée (première leçon non terminée)
  const nextRecommended = useMemo(
    () => findNextIncomplete(parts, completedSet),
    [parts, completedSet]
  );

  const normalizedQuery = query.trim().toLowerCase();
  const filteredParts = useMemo(() => {
    if (!normalizedQuery) {
      return parts;
    }
    return parts
      .map((part) => ({
        ...part,
        lessons: part.lessons.filter(
          (l) =>
            l.title.toLowerCase().includes(normalizedQuery) ||
            l.subtitle.toLowerCase().includes(normalizedQuery) ||
            l.number.toLowerCase().includes(normalizedQuery) ||
            (l.osiFocus?.toLowerCase().includes(normalizedQuery) ?? false)
        ),
      }))
      .filter((p) => p.lessons.length > 0);
  }, [parts, normalizedQuery]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* En-tête global */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size={36} />
            <div>
              <p className="font-mono text-sm font-bold tracking-tight flex items-center gap-1.5">
                <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent-fg)]">
                  Strate
                </span>
                <span className="hidden xs:inline text-[var(--fg-muted)] font-normal">
                  ·
                </span>
                <span className="hidden sm:inline">
                  Virtualisation, Réseau &amp; Cloud
                </span>
              </p>
              <p className="hidden sm:block font-mono text-[11px] text-[var(--fg-muted)]">
                Cours interactif illustré étape par étape en projection isométrique
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NextLink
              href="/demo"
              className="hidden md:inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              Labo Primitives
            </NextLink>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {/* Bandeau d'introduction (Hero éditorial) */}
        <section className="card-editorial p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8">
              <div className="inline-flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-bold text-[var(--accent-fg)]">
                  CURSUS COMPLET · ÉTUDIANTS EN INFORMATIQUE
                </span>
                <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 text-[var(--fg-muted)]">
                  4 parties · {totalLessons} leçons · {totalSteps} étapes animées
                </span>
              </div>

              <h1 className="mt-3 font-mono text-2xl sm:text-4xl font-bold tracking-tight text-[var(--fg)]">
                Comprendre la virtualisation, le modèle OSI et le cloud de l&apos;intérieur.
              </h1>

              <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-[var(--fg-muted)]">
                Chaque mécanisme — du <strong className="text-[var(--fg)]">VM Exit matériel (VT-x / EPT)</strong> à{" "}
                <strong className="text-[var(--fg)]">l&apos;encapsulation complète des 7 couches OSI</strong>, puis des{" "}
                <strong className="text-[var(--fg)]">tunnels VXLAN</strong> jusqu&apos;aux{" "}
                <strong className="text-[var(--fg)]">architectures VPC Multi-AZ</strong> — se démonte sous vos yeux étape par étape avec les véritables en-têtes protocolaires.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <NextLink
                  href={`/${nextRecommended.part.slug}/${nextRecommended.lesson.slug}`}
                  className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 font-mono text-xs sm:text-sm font-bold text-[var(--accent-fg)]"
                >
                  {completedCount > 0
                    ? `▶ Continuer : Leçon ${nextRecommended.lesson.number} — ${nextRecommended.lesson.title}`
                    : `▶ Commencer le cours (1.1 — ${parts[0].lessons[0].title})`}
                </NextLink>

                <NextLink
                  href="/reseau-osi/encapsulation-decapsulation"
                  className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-4 py-2.5 font-mono text-xs font-semibold text-[var(--fg)]"
                >
                  ★ Scène phare 2.2 : Encapsulation OSI
                </NextLink>
              </div>
            </div>

            {/* Carte de progression globale */}
            <div className="lg:col-span-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/75 p-5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-bold uppercase tracking-wider text-[var(--fg)]">
                  Votre progression
                </span>
                <span className="font-bold text-[var(--accent-fg)] bg-[var(--accent-soft)] rounded px-2 py-0.5">
                  {pct} %
                </span>
              </div>

              <p className="mt-2 font-mono text-2xl font-bold text-[var(--fg)]">
                {completedCount}{" "}
                <span className="text-sm font-normal text-[var(--fg-muted)]">
                  / {totalLessons} leçons validées
                </span>
              </p>

              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-4 flex items-center justify-between font-mono text-[11px] text-[var(--fg-muted)]">
                <span>⏱ Durée totale : ~{Math.round(totalMinutes / 60)} h {totalMinutes % 60} min</span>
                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={resetCourseProgress}
                    className="underline hover:text-[var(--fg)] cursor-pointer"
                  >
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Barre de filtre rapide + raccourcis des 4 parties */}
        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            {parts.map((p) => (
              <a
                key={p.slug}
                href={`#part-${p.slug}`}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 font-semibold text-[var(--fg)] hover:border-[var(--border-strong)]"
              >
                {p.number}. {p.shortTitle} ({p.lessons.length})
              </a>
            ))}
          </div>

          <div className="relative sm:w-80">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrer une notion (TCP, ARP, EPT, VXLAN, VPC…)"
              aria-label="Filtrer les leçons du cours"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 font-mono text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </div>

        {/* Liste des 4 parties et leurs leçons */}
        <div className="mt-8 space-y-10">
          {filteredParts.map((part) => {
            const partDone = part.lessons.filter((l) =>
              completedSet.has(makeLessonKey(part.slug, l.slug))
            ).length;
            const partMinutes = part.lessons.reduce(
              (s, l) => s + l.durationMinutes,
              0
            );

            return (
              <section
                key={part.slug}
                id={`part-${part.slug}`}
                className="scroll-mt-20 space-y-4"
              >
                <div className="card-editorial flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
                    <PartMiniIso partSlug={part.slug} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span className="rounded bg-[var(--bg)] border border-[var(--border)] px-2 py-0.5 font-bold">
                          PARTIE {part.number}
                        </span>
                        <span className="text-[var(--fg-muted)]">
                          {part.lessons.length} leçons · ~{partMinutes} min
                        </span>
                        <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-bold text-[var(--accent-fg)]">
                          {partDone}/{part.lessons.length} terminées
                        </span>
                      </div>
                      <h2 className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-[var(--fg)]">
                        {part.title}
                      </h2>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)] max-w-3xl">
                        {part.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {part.lessons.map((lesson, idx) => {
                    const isDone = completedSet.has(
                      makeLessonKey(part.slug, lesson.slug)
                    );
                    const savedStep =
                      progress.lastStepByLesson[
                        makeLessonKey(part.slug, lesson.slug)
                      ];

                    return (
                      <NextLink
                        key={lesson.slug}
                        href={`/${part.slug}/${lesson.slug}`}
                        className="card-editorial group flex items-center justify-between gap-3.5 p-4 transition-all hover:border-[var(--border-strong)] hover:-translate-y-0.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                            <span className="font-bold text-[var(--fg)]">
                              Leçon {lesson.number}
                            </span>
                            <span className="text-[var(--fg-muted)]">·</span>
                            <span className="text-[var(--fg-muted)]">
                              ⏱ {lesson.durationMinutes} min
                            </span>
                            <span className="text-[var(--fg-muted)]">·</span>
                            <span className="text-[var(--fg-muted)]">
                              {lesson.steps.length} étapes
                            </span>
                            {lesson.osiFocus && (
                              <span className="rounded bg-[var(--info-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--info-fg)]">
                                {lesson.osiFocus}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-1 font-mono text-sm sm:text-base font-bold text-[var(--fg)] group-hover:underline">
                            {lesson.title}
                          </h3>

                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                            {lesson.subtitle}
                          </p>

                          <div className="mt-2.5 flex items-center gap-2 font-mono text-[10.5px]">
                            {isDone ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-bold text-[var(--accent-fg)]">
                                ✓ Terminée
                              </span>
                            ) : savedStep !== undefined && savedStep > 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warn-soft)] px-2 py-0.5 font-semibold text-[var(--warn-fg)]">
                                En cours (étape {savedStep + 1}/{lesson.steps.length})
                              </span>
                            ) : (
                              <span className="text-[var(--fg-muted)]">
                                Ouvrir l&apos;animation →
                              </span>
                            )}
                          </div>
                        </div>

                        <LessonMiniIso
                          tone={part.tone}
                          layers={((idx % 3) + 1) as 1 | 2 | 3}
                        />
                      </NextLink>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      <footer className="mt-12 border-t border-[var(--border)] bg-[var(--bg-elevated)] py-6">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 font-mono text-xs text-[var(--fg-muted)] sm:px-6">
          <span>
            Strate — Cours interactif « Virtualisation, réseau et cloud computing ».
          </span>
          <span>
            Navigation clavier : ← → · Espace · R
          </span>
        </div>
      </footer>
    </div>
  );
}

