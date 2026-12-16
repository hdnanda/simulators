"use client";

import React from "react";

interface ResistanceBoxProps {
  label: string;
  type: "standard" | "high" | "shunt" | "conversion_high" | "fractional_shunt";
  activePlugs: Set<number>; // indices of plugs that are PULLED OUT
  onTogglePlug: (index: number) => void;
  disabled?: boolean;
  onDelete?: () => void;
}

export const STANDARD_PLUG_VALUES = [1, 2, 2, 5, 10, 20, 20, 50];
export const HIGH_PLUG_VALUES = [500, 1000, 2000, 2000, 5000, 10000];
export const SHUNT_PLUG_VALUES = [5, 10, 20, 20, 50, 100];
export const HIGH_CONVERSION_PLUG_VALUES = [1, 2, 2, 5, 10, 20, 20, 50, 100, 200, 200, 500, 1000, 2000, 2000, 5000];
export const FRACTIONAL_SHUNT_PLUG_VALUES = [0.01, 0.02, 0.02, 0.05, 0.1, 0.2, 0.2, 0.5, 1, 2, 2, 5];

export default function ResistanceBoxControl({
  label,
  type = "standard",
  activePlugs,
  onTogglePlug,
  disabled = false,
  onDelete,
}: ResistanceBoxProps) {
  const plugs =
    type === "high"
      ? HIGH_PLUG_VALUES
      : type === "shunt"
      ? SHUNT_PLUG_VALUES
      : type === "conversion_high"
      ? HIGH_CONVERSION_PLUG_VALUES
      : type === "fractional_shunt"
      ? FRACTIONAL_SHUNT_PLUG_VALUES
      : STANDARD_PLUG_VALUES;

  const isDense = plugs.length > 8;

  return (
    <div className="bg-[#1f1610] border-2 border-[#422c1b] rounded-xl p-3 shadow-2xl w-full select-none">
      {/* Wooden Case Header with Stamped Brass Nameplate */}
      <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[#422c1b]">
        <span className="text-xs font-mono font-bold tracking-wider uppercase text-amber-200">
          {label}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-amber-500/70">
            Click plug to toggle
          </span>
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="text-zinc-500 hover:text-rose-400 no-comp-drag font-mono text-sm leading-none px-1 rounded transition"
              title="Remove from workbench"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Polished Teakwood Bed with Heavy Brass Blocks & Conical Plug Holes */}
      <div className="bg-[#120c08] border border-[#3b2718] rounded-lg p-3 shadow-inner">
        <div className="flex flex-wrap items-center gap-2.5 justify-center">
          {plugs.map((val, idx) => {
            const isPulled = activePlugs.has(idx);

            return (
              <button
                key={`${val}-${idx}`}
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePlug(idx);
                }}
                className={`no-comp-drag group flex flex-col items-center justify-center ${
                  isDense ? "min-w-[44px] h-14 px-1" : "min-w-[50px] h-16 px-1"
                } rounded border transition-all ${
                  isPulled
                    ? "bg-[#18110a] border-amber-500/60 shadow-[inset_0_0_8px_rgba(0,0,0,0.9)]"
                    : "bg-gradient-to-b from-[#3a2717] to-[#24170d] border-[#593b22] hover:border-amber-400"
                }`}
                title={`Click to ${isPulled ? "insert" : "remove"} ${val} Ω plug`}
              >
                {/* Plug Top Head / Empty Conical Receptacle */}
                <div className="h-6 flex items-center justify-center">
                  {isPulled ? (
                    /* Open Dark Conical Hole */
                    <div className="w-3.5 h-3.5 rounded-full bg-black border border-amber-900 shadow-inner flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-zinc-900" />
                    </div>
                  ) : (
                    /* Conical Brass Plug with Fluted Bakelite Head */
                    <div className="w-7 h-5 rounded-t bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 border border-amber-200 shadow flex flex-col items-center justify-center">
                      <div className="w-4 h-1 rounded-full bg-amber-800" />
                    </div>
                  )}
                </div>

                {/* Stamped Brass Block with Value Engraving */}
                <div className="w-full bg-gradient-to-b from-[#402a19] to-[#2b1c11] border-t border-[#543821] py-1 text-center mt-1">
                  <span className="font-mono text-[10px] font-bold text-amber-300 tracking-tight whitespace-nowrap">
                    {val}
                  </span>
                </div>

                {/* State Indicator */}
                <span className="text-[8px] font-mono text-zinc-500 leading-none pb-0.5">
                  {isPulled ? "OUT" : "IN"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
