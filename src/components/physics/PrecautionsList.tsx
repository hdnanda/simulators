"use client";

import React, { useState } from "react";
import { ShieldCheck, CheckSquare, Square } from "lucide-react";
import { ExperimentId, PrecautionItem } from "@/types/physics";

interface PrecautionsListProps {
  experimentId: ExperimentId;
}

export default function PrecautionsList({ experimentId }: PrecautionsListProps) {
  const precautionsMap: Partial<Record<ExperimentId, string[]>> = {
    exp1_resistivity: [
      "The connections should be neat, clean, tight, and well-insulated.",
      "The key should be inserted only while taking readings to prevent excessive heating of the wire.",
      "Current should not exceed 1.0 A to 1.5 A to keep temperature and wire resistance constant (Ohm's Law holds at constant temperature).",
      "The voltmeter must always be connected in parallel, and ammeter in series, with correct polarity (+ to +).",
      "Screw gauge should be checked for zero error, and ratchet must be turned until 3 clicks are heard.",
      "The wire should be stretched straight without kinks when measuring its length with the meter scale.",
    ],
    exp2_meter_bridge: [
      "All the plugs in the resistance box should be tight to prevent high contact resistance.",
      "Clean the connecting wire ends with sandpaper before making connections to brass strips.",
      "The jockey should be tapped gently, NOT dragged or slid along the wire (sliding scrapes and thins the wire, altering uniformity of cross-section).",
      "Resistance in the box R should be chosen such that the null point lies near the middle of the scale (40 cm to 60 cm) for maximum sensitivity of Wheatstone bridge.",
      "Insert the key K only while locating the balance point to avoid cell discharge.",
    ],
    exp3_series_parallel: [
      "Measure individual resistances R₁ and R₂ accurately before connecting them in combination.",
      "When connecting in series, ensure the end-to-end joint is firmly twisted and insulated.",
      "When connecting in parallel, both wires must have equal contact pressure under the gap binding screws.",
      "Choose known resistance R to keep the null point within 40 cm to 60 cm for both combinations.",
      "Do not drag the jockey along the meter wire; always tap gently perpendicularly.",
    ],
    exp4_galvanometer: [
      "High resistance box R must be introduced BEFORE closing the primary key K₁ to protect the delicate galvanometer coil from heavy current burnout.",
      "Key K₁ should be closed first, and then key K₂; while opening, open K₂ first, then K₁.",
      "The initial deflection θ should be an even number of divisions so that θ/2 is an exact whole division without fractional parallax.",
      "The EMF of the cell must remain strictly constant throughout the experiment (use a freshly charged Leclanché or Daniel cell, or regulated DC supply).",
      "Shunt resistance box S must use non-inductive thick brass plugs.",
    ],
  };

  const list = precautionsMap[experimentId] || [];
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const checkedCount = Object.values(checkedItems).filter(Boolean).length;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-md w-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
            Laboratory Precautions & Best Practices Checklist
          </span>
        </div>
        <span className="text-[11px] font-mono text-zinc-400">
          Reviewed:{" "}
          <strong className="text-emerald-400">
            {checkedCount} / {list.length}
          </strong>
        </span>
      </div>

      <div className="space-y-2">
        {list.map((precaution, idx) => {
          const isChecked = !!checkedItems[idx];
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggleCheck(idx)}
              className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-start gap-2.5 text-xs ${
                isChecked
                  ? "bg-emerald-950/20 border-emerald-800/40 text-emerald-300"
                  : "bg-zinc-950/70 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
              }`}
            >
              {isChecked ? (
                <CheckSquare className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-zinc-600 flex-shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed font-sans">{precaution}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
