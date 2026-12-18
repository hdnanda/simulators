"use client";

import React, { useState, useEffect } from "react";
import { SectionId } from "./chemistryData";
import SaltAnalysisWorkbench from "./SaltAnalysisWorkbench";
import RedoxTitrationWorkbench from "./RedoxTitrationWorkbench";
import OrganicTestsWorkbench from "./OrganicTestsWorkbench";
import BiomoleculeWorkbench from "./BiomoleculeWorkbench";
import {
  FlaskConical,
  Scale,
  Sparkles,
  RotateCcw,
  ShieldAlert,
  Microscope,
} from "lucide-react";

interface SectionTab {
  id: SectionId;
  title: string;
  shortTitle: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
}

const SECTIONS: SectionTab[] = [
  {
    id: "salt_analysis",
    title: "1. Qualitative Salt Analysis (Inorganic)",
    shortTitle: "Salt Analysis",
    subtitle: "Cation & Anion Identification",
    icon: FlaskConical,
    accentColor: "text-amber-400 border-amber-500 bg-amber-500/10",
  },
  {
    id: "redox_titration",
    title: "2. Redox Titration (KMnO₄ Volumetric)",
    shortTitle: "Redox Titration",
    subtitle: "Self-indicating KMnO₄ Endpoint",
    icon: Scale,
    accentColor: "text-purple-400 border-purple-500 bg-purple-500/10",
  },
  {
    id: "organic_tests",
    title: "3. Organic Functional Group Tests",
    shortTitle: "Organic Analysis",
    subtitle: "Diagnostic Functional Tests",
    icon: Sparkles,
    accentColor: "text-emerald-400 border-emerald-500 bg-emerald-500/10",
  },
  {
    id: "biomolecule_tests",
    title: "4. Biomolecule Identification",
    shortTitle: "Biomolecule Identification",
    subtitle: "Qualitative Biomolecule Tests",
    icon: Microscope,
    accentColor: "text-cyan-400 border-cyan-500 bg-cyan-500/10",
  },
];

interface ChemistryLabAppProps {
  onSwitchToPhysics?: () => void;
}

export default function ChemistryLabApp({ onSwitchToPhysics }: ChemistryLabAppProps) {
  const [activeSection, setActiveSection] = useState<SectionId>("salt_analysis");

  // Independent session seeds for each section (silent randomization)
  // salt_analysis starts at 100 (even), immediately giving Lead Acetate on first visit
  const [sessionSeeds, setSessionSeeds] = useState<Record<SectionId, number>>({
    salt_analysis: 100,
    redox_titration: 202,
    organic_tests: 303,
    biomolecule_tests: 404,
  });

  // Track session counter across browser page refreshes (React-only uniform random for biomolecules)
  useEffect(() => {
    setSessionSeeds((prev) => ({
      ...prev,
      biomolecule_tests: 18 + Math.floor(Math.random() * 18),
    }));
    try {
      const stored = sessionStorage.getItem("chem_salt_seed");
      if (stored !== null) {
        const next = (parseInt(stored, 10) + 1) || 100;
        sessionStorage.setItem("chem_salt_seed", next.toString());
        setSessionSeeds((prev) => ({ ...prev, salt_analysis: next }));
      } else {
        sessionStorage.setItem("chem_salt_seed", "100");
      }
    } catch {
      // ignore
    }
  }, []);

  const handleResetActiveSection = () => {
    setSessionSeeds((prev) => {
      const nextVal =
        activeSection === "biomolecule_tests"
          ? (Math.floor(prev.biomolecule_tests / 18) + 1) * 18 + Math.floor(Math.random() * 18)
          : prev[activeSection] + 1;
      if (typeof window !== "undefined" && activeSection === "salt_analysis") {
        try {
          sessionStorage.setItem("chem_salt_seed", nextVal.toString());
        } catch {
          // ignore
        }
      }
      return {
        ...prev,
        [activeSection]: nextVal,
      };
    });
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-black text-zinc-100 selection:bg-emerald-500/30 selection:text-white font-sans">
      {/* ── LEFT SIDEBAR (Desktop) / TOP TABS (Mobile) ────────────────── */}
      <aside className="w-full lg:w-72 xl:w-80 bg-zinc-950 border-b lg:border-b-0 lg:border-r border-zinc-800 flex-shrink-0 flex flex-col justify-between p-4 lg:p-5 lg:h-screen lg:sticky lg:top-0 z-30">
        <div className="space-y-6">
          {/* App Branding */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)] border border-emerald-300/40">
              <FlaskConical className="w-5 h-5 text-black" />
            </div>
            <div>
              <h1 className="font-mono text-sm font-bold tracking-tight text-white uppercase flex items-center gap-2">
                <span>Chemistry Lab</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-emerald-400 border border-emerald-500/30">
                  EXAM MODE
                </span>
              </h1>
              <p className="font-mono text-[10px] text-zinc-400 tracking-wider uppercase">
                CBSE / ISC Class 12 Practical
              </p>
            </div>
          </div>

          {/* Practical Navigation Tabs */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-zinc-500 font-bold px-2 mb-2">
              Chemistry Practical Sections
            </div>
            {SECTIONS.map((sec, idx) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all duration-150 flex items-center gap-3 ${
                    isActive
                      ? "bg-zinc-900 border-zinc-700 text-white shadow-lg scale-[1.01]"
                      : "bg-zinc-900/40 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      isActive
                        ? sec.id === "salt_analysis"
                          ? "bg-amber-500 text-black shadow-md"
                          : sec.id === "redox_titration"
                          ? "bg-purple-500 text-white shadow-md"
                          : sec.id === "organic_tests"
                          ? "bg-emerald-500 text-black shadow-md"
                          : "bg-cyan-500 text-black shadow-md"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate leading-tight">
                      {sec.shortTitle}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 mt-0.5 flex items-center gap-1.5">
                      <span>Section {idx + 1}</span>
                      <span>•</span>
                      <span className="truncate">{sec.subtitle}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Exam Environment Notice */}
          <div className="p-3 bg-zinc-900/50 border border-zinc-800/80 rounded-xl space-y-1 text-xs font-mono text-zinc-400">
            <div className="text-zinc-300 font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>Exam Environment:</span>
            </div>
            <p className="text-[11px] leading-relaxed text-zinc-500">
              Zero auto-identification, no formula hints, no digital numeric readouts. Observe physical phenomena and deduce results on your observation sheet.
            </p>
          </div>

          {/* Switch to Physics Lab (if provided) */}
          {onSwitchToPhysics && (
            <button
              type="button"
              onClick={onSwitchToPhysics}
              className="w-full py-2 px-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono rounded-lg border border-zinc-800 transition flex items-center justify-center gap-2"
            >
              <span>Switch to Physics Lab</span>
            </button>
          )}
        </div>

        {/* Footer controls: Silent Re-randomize / Reset */}
        <div className="pt-4 border-t border-zinc-800/80 space-y-2 mt-4 lg:mt-0">
          <button
            type="button"
            onClick={handleResetActiveSection}
            className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-zinc-200 text-xs font-mono font-semibold rounded-lg transition flex items-center justify-center gap-2 border border-zinc-700 shadow-sm"
            title="Silently assigns new unknown compound/analyte without revealing change"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
            <span>Reset Active Section (Silent)</span>
          </button>
          <div className="text-[10px] font-mono text-center text-zinc-500">
            Session Seed: #{sessionSeeds[activeSection]}
          </div>
        </div>
      </aside>

      {/* ── MAIN WORKSPACE CONTENT ───────────────────────────────────── */}
      <main className="flex-1 min-w-0 p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
        {activeSection === "salt_analysis" && (
          <SaltAnalysisWorkbench
            key={sessionSeeds.salt_analysis}
            sessionSeed={sessionSeeds.salt_analysis}
            onResetSession={handleResetActiveSection}
          />
        )}

        {activeSection === "redox_titration" && (
          <RedoxTitrationWorkbench
            key={sessionSeeds.redox_titration}
            sessionSeed={sessionSeeds.redox_titration}
            onResetSession={handleResetActiveSection}
          />
        )}

        {activeSection === "organic_tests" && (
          <OrganicTestsWorkbench
            key={sessionSeeds.organic_tests}
            sessionSeed={sessionSeeds.organic_tests}
            onResetSession={handleResetActiveSection}
          />
        )}

        {activeSection === "biomolecule_tests" && (
          <BiomoleculeWorkbench
            key={sessionSeeds.biomolecule_tests}
            sessionSeed={sessionSeeds.biomolecule_tests}
            onResetSession={handleResetActiveSection}
          />
        )}
      </main>
    </div>
  );
}
