"use client";

import { useSyncExternalStore } from "react";

const PROGRESS_KEY = "cloud-learn-progress-v1";
const PROGRESS_EVENT = "cloud-learn-progress-change";

export type StoredProgress = {
  completed: string[]; // format: `${partSlug}/${lessonSlug}`
  lastStepByLesson: Record<string, number>;
};

const EMPTY_PROGRESS: StoredProgress = {
  completed: [],
  lastStepByLesson: {},
};

let cachedRaw: string | null = null;
let cachedParsed: StoredProgress = EMPTY_PROGRESS;

function readStorage(): StoredProgress {
  if (typeof window === "undefined") {
    return EMPTY_PROGRESS;
  }
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedParsed = EMPTY_PROGRESS;
      return EMPTY_PROGRESS;
    }
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    cachedRaw = raw;
    cachedParsed = {
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      lastStepByLesson:
        parsed.lastStepByLesson && typeof parsed.lastStepByLesson === "object"
          ? parsed.lastStepByLesson
          : {},
    };
    return cachedParsed;
  } catch {
    return EMPTY_PROGRESS;
  }
}

function writeStorage(next: StoredProgress): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedParsed = next;
    window.localStorage.setItem(PROGRESS_KEY, raw);
  } catch {
    // Ignorer les erreurs de stockage (navigation privée / quota plein)
  }
  window.dispatchEvent(new Event(PROGRESS_EVENT));
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener(PROGRESS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PROGRESS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getServerSnapshot(): StoredProgress {
  return EMPTY_PROGRESS;
}

export function useCourseProgress(): StoredProgress {
  return useSyncExternalStore(subscribe, readStorage, getServerSnapshot);
}

export function makeLessonKey(partSlug: string, lessonSlug: string): string {
  return `${partSlug}/${lessonSlug}`;
}

export function markLessonComplete(partSlug: string, lessonSlug: string): void {
  const key = makeLessonKey(partSlug, lessonSlug);
  const current = readStorage();
  if (current.completed.includes(key)) {
    return;
  }
  writeStorage({
    ...current,
    completed: [...current.completed, key],
  });
}

export function saveLessonStep(
  partSlug: string,
  lessonSlug: string,
  stepIndex: number
): void {
  const key = makeLessonKey(partSlug, lessonSlug);
  const current = readStorage();
  if (current.lastStepByLesson[key] === stepIndex) {
    return;
  }
  writeStorage({
    ...current,
    lastStepByLesson: {
      ...current.lastStepByLesson,
      [key]: stepIndex,
    },
  });
}

export function resetCourseProgress(): void {
  writeStorage(EMPTY_PROGRESS);
}

