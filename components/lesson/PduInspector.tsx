"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import type { StepHeader, StepMetric } from "@/content/types";

const LAYER_BADGE_STYLE: Record<number, { bg: string; text: string; name: string }> = {
  0: { bg: "var(--purple-soft)", text: "var(--purple-fg)", name: "EXT" },
  1: { bg: "var(--bg-muted)", text: "var(--fg)", name: "L1 Physique" },
  2: { bg: "var(--warn-soft)", text: "var(--warn-fg)", name: "L2 Liaison" },
  3: { bg: "var(--info-soft)", text: "var(--info-fg)", name: "L3 Réseau" },
  4: { bg: "var(--accent-soft)", text: "var(--accent-fg)", name: "L4 Transport" },
  5: { bg: "var(--purple-soft)", text: "var(--purple-fg)", name: "L5 Session" },
  6: { bg: "var(--warn-soft)", text: "var(--warn-fg)", name: "L6 Présentation" },
  7: { bg: "var(--info-soft)", text: "var(--info-fg)", name: "L7 Application" },
};

export type PduInspectorProps = {
  headers?: ReadonlyArray<StepHeader>;
  metrics?: ReadonlyArray<StepMetric>;
};

export const PduInspector = React.memo(function PduInspector({
  headers,
  metrics,
}: PduInspectorProps) {
  const reducedMotion = useReducedMotion() ?? false;

  if ((!headers || headers.length === 0) && (!metrics || metrics.length === 0)) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1.5">
      {metrics && metrics.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)]/95 px-2.5 py-1 shadow-xs"
            >
              <p className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--fg-muted)]">
                {m.label}
              </p>
              <p className="font-mono text-xs font-bold text-[var(--fg)]">
                {m.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {headers && headers.length > 0 && (
        <div
          aria-label="Structure de l'unité de données (PDU) courante"
          className="flex flex-wrap items-stretch gap-1.5"
        >
          {headers.map((h, idx) => {
            const style = LAYER_BADGE_STYLE[h.layer] ?? LAYER_BADGE_STYLE[0];
            const isAdded = h.state === "added";
            const isRemoved = h.state === "removed";
            const isModified = h.state === "modified";

            return (
              <motion.div
                key={`${h.layer}-${h.name ?? idx}`}
                initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
                animate={{
                  opacity: isRemoved ? 0.5 : 1,
                  scale: 1,
                }}
                transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
                className={`rounded-lg border px-2.5 py-1.5 bg-[var(--bg-elevated)]/95 ${
                  isAdded
                    ? "border-[var(--border-strong)] ring-2 ring-[var(--accent)]"
                    : isModified
                      ? "border-[var(--border-strong)] ring-2 ring-[var(--iso-net-left)]"
                      : isRemoved
                        ? "border-dashed border-[var(--border)] line-through"
                        : "border-[var(--border)]"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold"
                    style={{ backgroundColor: style.bg, color: style.text }}
                  >
                    {h.layer > 0 ? `L${h.layer}` : "TUN"}
                  </span>
                  <span className="font-mono text-[10.5px] font-bold text-[var(--fg)]">
                    {h.name ?? style.name}
                  </span>
                  {isAdded && (
                    <span className="font-mono text-[9.5px] font-bold text-[var(--accent-fg)] bg-[var(--accent-soft)] rounded px-1">
                      +ajout
                    </span>
                  )}
                  {isModified && (
                    <span className="font-mono text-[9.5px] font-bold text-[var(--warn-fg)] bg-[var(--warn-soft)] rounded px-1">
                      modifié
                    </span>
                  )}
                  {isRemoved && (
                    <span className="font-mono text-[9.5px] font-bold text-[var(--fg-muted)]">
                      −retiré
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap gap-1">
                  {h.fields.map((f) => (
                    <span
                      key={f}
                      className="rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg)]"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
});

