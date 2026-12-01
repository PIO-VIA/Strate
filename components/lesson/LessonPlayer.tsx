"use client";

import React, { useCallback, useEffect, useState } from "react";
import NextLink from "next/link";
import type { CoursePart, Lesson, Step } from "@/content/types";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { CourseSidebar } from "./CourseSidebar";
import { PduInspector } from "./PduInspector";
import { markLessonComplete, saveLessonStep } from "@/lib/progress";

export type LessonSceneComponentProps = {
  lesson: Lesson;
  steps: ReadonlyArray<Step>;
  step: Step;
  stepIndex: number;
  topOverlay: React.ReactNode;
  topActions: React.ReactNode;
};

export type AdjacentLessonLink = {
  partSlug: string;
  lessonSlug: string;
  number: string;
  title: string;
};

export type LessonPlayerProps = {
  parts: ReadonlyArray<CoursePart>;
  part: CoursePart;
  lesson: Lesson;
  lessonIndexInPart: number;
  prevLesson: AdjacentLessonLink | null;
  nextLesson: AdjacentLessonLink | null;
  renderScene: (props: LessonSceneComponentProps) => React.ReactNode;
  renderBelowCanvas?: (ctx: {
    step: Step;
    stepIndex: number;
    setStepIndex: (idx: number) => void;
  }) => React.ReactNode;
};

const SPEED_OPTIONS = [
  { label: "0.75×", factor: 1.35 },
  { label: "1×", factor: 1.0 },
  { label: "1.5×", factor: 0.65 },
] as const;

export function LessonPlayer({
  parts,
  part,
  lesson,
  lessonIndexInPart,
  prevLesson,
  nextLesson,
  renderScene,
  renderBelowCanvas,
}: LessonPlayerProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalSteps = lesson.steps.length;
  const safeIndex = Math.min(stepIndex, totalSteps - 1);
  const step = lesson.steps[safeIndex] ?? lesson.steps[0];
  const nextStepObj = lesson.steps[safeIndex + 1];

  const baseDuration = lesson.stepDurationMs ?? 5200;
  const effectiveDuration = Math.round(
    baseDuration * SPEED_OPTIONS[speedIdx].factor
  );

  // Sauvegarde de l'étape courante & validation automatique à la dernière étape
  useEffect(() => {
    saveLessonStep(part.slug, lesson.slug, safeIndex);
    if (safeIndex === totalSteps - 1) {
      markLessonComplete(part.slug, lesson.slug);
    }
  }, [part.slug, lesson.slug, safeIndex, totalSteps]);

  // Lecture automatique
  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((curr) => {
        if (curr >= totalSteps - 1) {
          setIsPlaying(false);
          return curr;
        }
        return curr + 1;
      });
    }, effectiveDuration);

    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIndex, totalSteps, effectiveDuration]);

  const goPrev = useCallback(() => {
    setIsPlaying(false);
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setIsPlaying(false);
    setStepIndex((i) => Math.min(totalSteps - 1, i + 1));
  }, [totalSteps]);

  const restart = useCallback(() => {
    setIsPlaying(false);
    setStepIndex(0);
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((playing) => {
      if (!playing && safeIndex >= totalSteps - 1) {
        setStepIndex(0);
      }
      return !playing;
    });
  }, [safeIndex, totalSteps]);

  // Raccourcis clavier (Flèches gauche/droite, Espace, R)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === " ") {
        // Ne pas intercepter Espace si le focus est explicitement sur un bouton ou lien
        if (target && (target.tagName === "BUTTON" || target.tagName === "A")) {
          return;
        }
        e.preventDefault();
        togglePlay();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        restart();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, togglePlay, restart]);

  const topOverlay = (
    <PduInspector headers={step.headers} metrics={step.metrics} />
  );

  const topActions = (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setSpeedIdx((i) => (i + 1) % SPEED_OPTIONS.length)}
        title="Changer la vitesse de lecture automatique"
        className="btn-tactile rounded-lg bg-[var(--bg-elevated)] px-2 py-1.5 font-mono text-[11px] font-semibold text-[var(--fg-muted)] cursor-pointer"
      >
        {SPEED_OPTIONS[speedIdx].label}
      </button>
      <button
        type="button"
        onClick={restart}
        title="Recommencer la leçon (R)"
        className="btn-tactile rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs font-medium text-[var(--fg)] cursor-pointer"
      >
        ↺ Rejouer
      </button>
      <button
        type="button"
        onClick={togglePlay}
        aria-pressed={isPlaying}
        title="Lecture / Pause (Espace)"
        className={`btn-tactile rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold cursor-pointer ${
          isPlaying
            ? "bg-[var(--accent)] text-[var(--accent-fg)]"
            : "bg-[var(--bg-elevated)] text-[var(--fg)]"
        }`}
      >
        {isPlaying ? "⏸ Pause" : "▶ Lecture"}
      </button>
    </div>
  );

  // Progression des objectifs cochés au fil des étapes
  const unlockedObjectivesCount = Math.ceil(
    ((safeIndex + 1) / totalSteps) * lesson.objectives.length
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Barre supérieure globale */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3 px-3 py-2.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            {/* Bouton sommaire mobile */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Ouvrir le sommaire des leçons"
              className="btn-tactile inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg)] font-mono text-sm cursor-pointer"
            >
              ☰
            </button>

            {/* Bouton repli barre latérale desktop */}
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={
                sidebarOpen
                  ? "Masquer le sommaire latéral"
                  : "Afficher le sommaire latéral"
              }
              title={sidebarOpen ? "Replier le sommaire" : "Afficher le sommaire"}
              className="btn-tactile hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg)] font-mono text-xs cursor-pointer"
            >
              {sidebarOpen ? "⇤" : "⇥"}
            </button>

            <NextLink
              href="/"
              className="flex items-center gap-2.5 rounded-lg px-1 py-0.5 focus-visible:outline-2 focus-visible:outline-[var(--border-strong)]"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-fg)]">
                ISO
              </span>
              <span className="font-mono text-sm font-bold tracking-tight">
                Cloud{" "}
                <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent-fg)]">
                  &amp; Réseau
                </span>
              </span>
            </NextLink>
          </div>

          <div className="hidden md:flex items-center gap-1.5 font-mono text-xs">
            {parts.map((p) => {
              const activePart = p.slug === part.slug;
              return (
                <NextLink
                  key={p.slug}
                  href={`/${p.slug}/${p.lessons[0].slug}`}
                  className={`rounded-lg px-2.5 py-1.5 transition-colors ${
                    activePart
                      ? "btn-tactile bg-[var(--accent)] font-bold text-[var(--accent-fg)]"
                      : "text-[var(--fg-muted)] hover:bg-[var(--bg)] hover:text-[var(--fg)]"
                  }`}
                >
                  {p.number}. {p.shortTitle}
                </NextLink>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <NextLink
              href="/"
              className="hidden sm:inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              Sommaire
            </NextLink>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Tiroir mobile du sommaire */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-[var(--border)] bg-[var(--bg)] shadow-xl">
            <CourseSidebar
              parts={parts}
              currentPartSlug={part.slug}
              currentLessonSlug={lesson.slug}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Corps en 3 colonnes (Sommaire gauche + Scène centrale + Explication droite) */}
      <div className="flex flex-1">
        {sidebarOpen && (
          <div className="hidden lg:block w-64 xl:w-72 shrink-0 border-r border-[var(--border)]">
            <div className="sticky top-[57px] h-[calc(100vh-57px)]">
              <CourseSidebar
                parts={parts}
                currentPartSlug={part.slug}
                currentLessonSlug={lesson.slug}
              />
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1 px-3.5 py-5 sm:px-6 lg:py-6">
          <div className="mx-auto max-w-[1380px] grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Zone Scène (au-dessus sur mobile, à gauche/centre sur grand écran) */}
            <div className="xl:col-span-8 flex flex-col gap-4">
              {/* En-tête de la leçon */}
              <div className="card-editorial p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs text-[var(--fg-muted)]">
                      {part.number}. {part.title} / Leçon {lessonIndexInPart + 1}{" "}
                      sur {part.lessons.length}
                    </p>
                    <h1 className="mt-1 font-mono text-xl sm:text-2xl font-bold tracking-tight text-[var(--fg)]">
                      {lesson.number} — {lesson.title}
                    </h1>
                    <p className="mt-1 text-sm text-[var(--fg-muted)]">
                      {lesson.subtitle}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] shrink-0">
                    <span className="rounded-full border border-[var(--border-strong)] bg-[var(--warn-soft)] px-2.5 py-0.5 font-semibold text-[var(--warn-fg)]">
                      ⏱ {lesson.durationMinutes} min
                    </span>
                    <span className="rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-semibold text-[var(--accent-fg)]">
                      {lesson.level}
                    </span>
                    {lesson.osiFocus && (
                      <span className="rounded-full border border-[var(--border-strong)] bg-[var(--info-soft)] px-2.5 py-0.5 font-semibold text-[var(--info-fg)]">
                        {lesson.osiFocus}
                      </span>
                    )}
                    <span className="rounded-full border border-[var(--border-strong)] bg-[var(--purple-soft)] px-2.5 py-0.5 font-semibold text-[var(--purple-fg)]">
                      {totalSteps} étapes
                    </span>
                  </div>
                </div>

                {/* Scène isométrique SVG */}
                <div className="mt-4">
                  {renderScene({
                    lesson,
                    steps: lesson.steps,
                    step,
                    stepIndex: safeIndex,
                    topOverlay,
                    topActions,
                  })}
                </div>
              </div>

              {/* Barre de progression / frise des étapes cliquable */}
              <nav
                aria-label="Étapes de la leçon"
                className="card-editorial px-4 py-3.5"
              >
                <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                  <span>Dans cette leçon</span>
                  <span>
                    Étape {safeIndex + 1} sur {totalSteps}
                  </span>
                </div>

                <div className="overflow-x-auto pb-1">
                  <ol
                    className="grid gap-1.5 min-w-[480px]"
                    style={{
                      gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))`,
                    }}
                  >
                    {lesson.steps.map((s, idx) => {
                      const isCurrent = idx === safeIndex;
                      const isPast = idx < safeIndex;
                      return (
                        <li key={s.id} className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setIsPlaying(false);
                              setStepIndex(idx);
                            }}
                            aria-current={isCurrent ? "step" : undefined}
                            aria-label={`Aller à l'étape ${idx + 1} : ${s.title}`}
                            className="group flex w-full flex-col items-center gap-1.5 rounded-lg p-1 text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--border-strong)]"
                          >
                            <span
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-full border font-mono text-xs font-bold transition-all ${
                                isCurrent
                                  ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)] scale-105"
                                  : isPast
                                    ? "border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent-fg)]"
                                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] group-hover:border-[var(--border-strong)]"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span
                              className={`line-clamp-2 font-mono text-[10px] leading-tight ${
                                isCurrent
                                  ? "font-bold text-[var(--fg)]"
                                  : "text-[var(--fg-muted)]"
                              }`}
                            >
                              {s.title}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </nav>

              {/* Contenu complémentaire sous le canevas (tableau récap OSI 2.10, vue 3D R3F 1.2...) */}
              {renderBelowCanvas
                ? renderBelowCanvas({
                    step,
                    stepIndex: safeIndex,
                    setStepIndex: (idx) => {
                      setIsPlaying(false);
                      setStepIndex(idx);
                    },
                  })
                : null}
            </div>

            {/* Panneau latéral droit : Explication détaillée + Opérations + Objectifs */}
            <div className="xl:col-span-4 flex flex-col gap-4">
              <section
                aria-live="polite"
                className="card-editorial flex flex-col gap-4 p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    Étape {safeIndex + 1} / {totalSteps}
                  </span>
                  {step.badge && (
                    <span className="rounded-md border border-[var(--border-strong)] bg-[var(--info-soft)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--info-fg)]">
                      {step.badge}
                    </span>
                  )}
                </div>

                <h2 className="font-mono text-lg font-bold leading-snug text-[var(--fg)]">
                  {step.title}
                </h2>

                <p className="text-sm leading-relaxed text-[var(--fg)]/90 whitespace-pre-line">
                  {step.description}
                </p>

                {step.tip && (
                  <div className="rounded-xl border border-[var(--border-strong)]/40 bg-[var(--accent-soft)]/75 p-3.5">
                    <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[var(--accent-fg)]">
                      💡 Bon à savoir
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--accent-fg)]">
                      {step.tip}
                    </p>
                  </div>
                )}

                {step.operations && step.operations.length > 0 && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3.5">
                    <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                      Opérations effectuées
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed">
                      {step.operations.map((op) => (
                        <li key={op} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[var(--accent-soft)] font-mono text-[11px] font-bold text-[var(--accent-fg)]"
                          >
                            +
                          </span>
                          <span>{op}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Contrôles Précédent / Suivant */}
                <div className="mt-1 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={safeIndex === 0}
                    className="btn-tactile rounded-lg bg-[var(--bg-elevated)] px-3.5 py-2.5 font-mono text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    ← Précédent
                  </button>

                  {nextStepObj ? (
                    <button
                      type="button"
                      onClick={goNext}
                      className="btn-tactile flex-1 rounded-lg bg-[var(--accent)] px-3.5 py-2.5 font-mono text-xs font-bold text-[var(--accent-fg)] cursor-pointer text-left truncate"
                    >
                      Suivant : {nextStepObj.title} →
                    </button>
                  ) : nextLesson ? (
                    <NextLink
                      href={`/${nextLesson.partSlug}/${nextLesson.lessonSlug}`}
                      className="btn-tactile flex-1 rounded-lg bg-[var(--accent)] px-3.5 py-2.5 font-mono text-xs font-bold text-[var(--accent-fg)] text-center truncate"
                    >
                      Leçon {nextLesson.number} →
                    </NextLink>
                  ) : (
                    <button
                      type="button"
                      onClick={restart}
                      className="btn-tactile flex-1 rounded-lg bg-[var(--accent)] px-3.5 py-2.5 font-mono text-xs font-bold text-[var(--accent-fg)] cursor-pointer"
                    >
                      ↺ Recommencer
                    </button>
                  )}
                </div>

                <p className="text-center font-mono text-[10.5px] text-[var(--fg-muted)]">
                  <kbd className="rounded border border-[var(--border)] px-1">←</kbd>{" "}
                  <kbd className="rounded border border-[var(--border)] px-1">→</kbd> étape ·{" "}
                  <kbd className="rounded border border-[var(--border)] px-1">R</kbd> rejouer ·{" "}
                  <kbd className="rounded border border-[var(--border)] px-1">Espace</kbd>{" "}
                  {isPlaying ? "pause" : "lecture"}
                </p>
              </section>

              {/* Carte Objectifs d'apprentissage */}
              <section className="card-editorial p-4">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Vous allez maîtriser
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed">
                  {lesson.objectives.map((obj, idx) => {
                    const checked = idx < unlockedObjectivesCount;
                    return (
                      <li key={obj} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border font-mono text-[10px] font-bold transition-colors ${
                            checked
                              ? "border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)]"
                              : "border-[var(--border)] bg-[var(--bg)] text-transparent"
                          }`}
                        >
                          ✓
                        </span>
                        <span
                          className={
                            checked
                              ? "text-[var(--fg)] font-medium"
                              : "text-[var(--fg-muted)]"
                          }
                        >
                          {obj}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Navigation entre leçons */}
              <div className="grid grid-cols-2 gap-2.5">
                {prevLesson ? (
                  <NextLink
                    href={`/${prevLesson.partSlug}/${prevLesson.lessonSlug}`}
                    className="card-editorial p-3 hover:border-[var(--border-strong)] transition-colors"
                  >
                    <p className="font-mono text-[10px] uppercase text-[var(--fg-muted)]">
                      ← Précédente ({prevLesson.number})
                    </p>
                    <p className="mt-0.5 line-clamp-1 font-mono text-xs font-semibold text-[var(--fg)]">
                      {prevLesson.title}
                    </p>
                  </NextLink>
                ) : (
                  <div />
                )}

                {nextLesson ? (
                  <NextLink
                    href={`/${nextLesson.partSlug}/${nextLesson.lessonSlug}`}
                    className="card-editorial p-3 text-right hover:border-[var(--border-strong)] transition-colors"
                  >
                    <p className="font-mono text-[10px] uppercase text-[var(--fg-muted)]">
                      Suivante ({nextLesson.number}) →
                    </p>
                    <p className="mt-0.5 line-clamp-1 font-mono text-xs font-semibold text-[var(--fg)]">
                      {nextLesson.title}
                    </p>
                  </NextLink>
                ) : (
                  <NextLink
                    href="/"
                    className="card-editorial p-3 text-right hover:border-[var(--border-strong)] transition-colors"
                  >
                    <p className="font-mono text-[10px] uppercase text-[var(--fg-muted)]">
                      Fin du parcours →
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-[var(--fg)]">
                      Retour au sommaire
                    </p>
                  </NextLink>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

