"use client";

import React, { useState } from "react";
import ChemistryLabApp from "@/components/chemistry/ChemistryLabApp";
import PhysicsLabApp from "@/components/physics/PhysicsLabApp";

export default function Home() {
  const [activeLab, setActiveLab] = useState<"chemistry" | "physics">("chemistry");

  return (
    <div className="relative min-h-screen bg-black">
      {/* Top Floating Lab Switcher */}
      <header className="fixed top-3 right-4 z-50 flex items-center gap-1.5 p-1 bg-zinc-950/90 backdrop-blur-md border border-zinc-800 rounded-xl shadow-2xl">
        <button
          type="button"
          onClick={() => setActiveLab("chemistry")}
          className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition ${
            activeLab === "chemistry"
              ? "bg-emerald-500 text-black shadow-md"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          🧪 Chemistry Lab
        </button>
        <button
          type="button"
          onClick={() => setActiveLab("physics")}
          className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition ${
            activeLab === "physics"
              ? "bg-amber-500 text-black shadow-md"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          ⚡ Physics Lab
        </button>
      </header>

      {/* Active Lab App */}
      {activeLab === "chemistry" ? (
        <ChemistryLabApp onSwitchToPhysics={() => setActiveLab("physics")} />
      ) : (
        <PhysicsLabApp />
      )}
    </div>
  );
}
