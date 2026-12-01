"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";

const DynamicHypervisorScene3D = dynamic(() => import("./HypervisorScene3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[360px] w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] font-mono text-xs text-[var(--fg-muted)]">
      Chargement à la demande du moteur 3D WebGL (React Three Fiber)…
    </div>
  ),
});

export function LazyHypervisorPanel() {
  const [open, setOpen] = useState(false);

  return (
    <section className="card-editorial p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-[var(--purple-soft)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--purple-fg)]">
              BONUS 3D · WEBGL
            </span>
            <h3 className="font-mono text-sm font-bold text-[var(--fg)]">
              Maquette 3D interactive de l&apos;hyperviseur
            </h3>
          </div>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Manipulez la pile Matériel → Hyperviseur → Machines Virtuelles sous tous les angles (chargée uniquement à l&apos;ouverture).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="btn-tactile rounded-lg bg-[var(--accent)] px-3.5 py-2 font-mono text-xs font-bold text-[var(--accent-fg)] cursor-pointer"
        >
          {open ? "Fermer la vue 3D" : "🧊 Ouvrir l'explorateur 3D"}
        </button>
      </div>

      {open && (
        <div className="mt-4">
          <DynamicHypervisorScene3D />
        </div>
      )}
    </section>
  );
}

