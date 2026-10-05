"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  OrganicCompoundDefinition,
  ORGANIC_UNKNOWN_POOL,
  ORGANIC_REAGENTS,
  OrganicReagentId,
  calculateOrganicReaction,
  OrganicReactionResult,
  ORGANIC_DETAILS,
  checkOrganicAnswer,
  OrganicCheckResult,
} from "./chemistryData";
import ChemicalTestTube from "./ChemicalTestTube";
import ChemistryNotebookTable from "./ChemistryNotebookTable";
import EquationCheckCard from "./EquationCheckCard";
import {
  FlaskConical,
  Flame,
  Droplet,
  RotateCcw,
  Sparkles,
  Eye,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Check,
  Snowflake,
  Activity,
  Layers,
} from "lucide-react";

interface OrganicTubeState {
  id: number;
  label: string;
  hasSample: boolean;
  reagentId?: OrganicReagentId;
  reagentsAdded: Record<string, number>;
  lastReagent?: OrganicReagentId;
  isHeatedInWaterBath: boolean;
  isInIceBath: boolean;
  wasCooledInIceBath: boolean;
  wasHeatedInWaterBath?: boolean;
  isShaking: boolean;
  hasBeenShaken: boolean;
  pouredInto?: "water" | "na2co3" | "naoh";
  reactionResult?: OrganicReactionResult;
  litmusPaper?: {
    type: "blue" | "red";
    dipped: boolean;
    resultColor: "blue" | "red";
  };
}

interface OrganicTestsWorkbenchProps {
  sessionSeed: number;
  onResetSession: () => void;
}

export default function OrganicTestsWorkbench({
  sessionSeed,
  onResetSession,
}: OrganicTestsWorkbenchProps) {
  // Select unknown organic compound based on seed (hidden from student)
  const unknownCompound: OrganicCompoundDefinition = useMemo(() => {
    const idx = Math.abs(sessionSeed) % ORGANIC_UNKNOWN_POOL.length;
    return ORGANIC_UNKNOWN_POOL[idx];
  }, [sessionSeed]);

  const createFreshTube = (id: number, label: string): OrganicTubeState => ({
    id,
    label,
    hasSample: false,
    reagentsAdded: {},
    isHeatedInWaterBath: false,
    isInIceBath: false,
    wasCooledInIceBath: false,
    wasHeatedInWaterBath: false,
    isShaking: false,
    hasBeenShaken: false,
  });

  // Student test tubes: fresh tubes are spawned for each test
  const [tubes, setTubes] = useState<OrganicTubeState[]>([
    createFreshTube(1, "Tube A"),
    createFreshTube(2, "Tube B"),
    createFreshTube(3, "Tube C"),
  ]);
  const [activeTubeId, setActiveTubeId] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | "Carbonyl & Unsaturation" | "Acids & Esters" | "Amines & Diazotisation" | "Alcohols & Phenols"
  >("All");

  // Organic Deduction & Answer Checker State
  const [deductionInput, setDeductionInput] = useState<string>("");
  const [deductionResult, setDeductionResult] = useState<OrganicCheckResult>({
    status: "empty",
    message: "",
  });
  const [hasRevealedAnswer, setHasRevealedAnswer] = useState<boolean>(false);

  // Reset deduction state when session seed changes
  useEffect(() => {
    setDeductionInput("");
    setDeductionResult({ status: "empty", message: "" });
    setHasRevealedAnswer(false);
  }, [sessionSeed]);

  const handleCheckDeduction = () => {
    const result = checkOrganicAnswer(deductionInput, unknownCompound);
    setDeductionResult(result);
  };

  const activeTube = tubes.find((t) => t.id === activeTubeId) || tubes[0];

  const updateActiveTube = (updater: (tube: OrganicTubeState) => OrganicTubeState) => {
    setTubes((prev) =>
      prev.map((t) => (t.id === activeTubeId ? updater(t) : t))
    );
  };

  // Add fresh tube to rack
  const handleAddNewTube = () => {
    const nextId = tubes.length > 0 ? Math.max(...tubes.map((t) => t.id)) + 1 : 1;
    const labelLetter = String.fromCharCode(64 + Math.min(nextId, 26));
    const newTube = createFreshTube(nextId, `Tube ${labelLetter}`);
    setTubes((prev) => [...prev, newTube]);
    setActiveTubeId(nextId);
  };

  // Delete active tube
  const handleDeleteActiveTube = () => {
    if (tubes.length <= 1) {
      // Just reset the single tube
      updateActiveTube(() => createFreshTube(activeTubeId, "Tube A"));
      return;
    }
    const remaining = tubes.filter((t) => t.id !== activeTubeId);
    setTubes(remaining);
    setActiveTubeId(remaining[0].id);
  };

  // Transfer portion of sample into active tube
  const handleAddSample = () => {
    updateActiveTube((tube) => {
      const next = { ...tube, hasSample: true };
      if (tube.lastReagent) {
        next.reactionResult = calculateOrganicReaction(
          unknownCompound,
          tube.lastReagent,
          tube.isHeatedInWaterBath,
          {
            allReagents: tube.reagentsAdded,
            isInIceBath: tube.isInIceBath,
            wasCooledInIceBath: tube.wasCooledInIceBath,
            wasHeatedInWaterBath: tube.wasHeatedInWaterBath,
            isShaken: tube.hasBeenShaken,
            pouredInto: tube.pouredInto,
          }
        );
      }
      return next;
    });
  };

  // Add reagent to active tube
  const handleAddReagent = (reagentId: OrganicReagentId) => {
    // Litmus paper test handling
    if (reagentId === "litmus_blue" || reagentId === "litmus_red") {
      const paperType = reagentId === "litmus_blue" ? "blue" : "red";
      const nextReagents = {
        ...activeTube.reagentsAdded,
        [reagentId]: (activeTube.reagentsAdded[reagentId] || 0) + 1,
      };
      const reaction = activeTube.hasSample
        ? calculateOrganicReaction(unknownCompound, reagentId, activeTube.isHeatedInWaterBath, {
            allReagents: nextReagents,
            isInIceBath: activeTube.isInIceBath,
            wasCooledInIceBath: activeTube.wasCooledInIceBath,
            wasHeatedInWaterBath: activeTube.wasHeatedInWaterBath,
            isShaken: activeTube.hasBeenShaken,
            pouredInto: activeTube.pouredInto,
          })
        : {
            liquidColor: "transparent",
            liquidOpacity: 0.1,
            litmusResult: "no_change" as const,
            sensoryDescription: "Litmus strip dipped into empty tube. Add unknown sample first.",
          };

      const finalColor: "blue" | "red" =
        reaction.litmusResult === "turned_red"
          ? "red"
          : reaction.litmusResult === "turned_blue"
          ? "blue"
          : paperType;

      updateActiveTube((tube) => ({
        ...tube,
        reagentId,
        lastReagent: reagentId,
        reagentsAdded: nextReagents,
        reactionResult: reaction,
        litmusPaper: {
          type: paperType,
          dipped: true,
          resultColor: finalColor,
        },
      }));
      return;
    }

    // Normal chemical reagent addition
    updateActiveTube((tube) => {
      const nextReagents = {
        ...tube.reagentsAdded,
        [reagentId]: (tube.reagentsAdded[reagentId] || 0) + 1,
      };
      const wasCooled = tube.wasCooledInIceBath || tube.isInIceBath;

      const result = tube.hasSample
        ? calculateOrganicReaction(unknownCompound, reagentId, tube.isHeatedInWaterBath, {
            allReagents: nextReagents,
            isInIceBath: tube.isInIceBath,
            wasCooledInIceBath: wasCooled,
            wasHeatedInWaterBath: tube.wasHeatedInWaterBath,
            isShaken: tube.hasBeenShaken,
            pouredInto: tube.pouredInto,
          })
        : {
            liquidColor: "rgba(255,255,255,0.1)",
            liquidOpacity: 0.2,
            sensoryDescription:
              "Reagent added to empty tube. Pipette sample into tube to observe reaction.",
          };

      return {
        ...tube,
        reagentId,
        lastReagent: reagentId,
        reagentsAdded: nextReagents,
        reactionResult: result,
        litmusPaper: undefined,
      };
    });
  };

  // Heat active tube in water bath (~90°C)
  const handleToggleWaterBath = () => {
    updateActiveTube((tube) => {
      const nextHeated = !tube.isHeatedInWaterBath;
      const nextWasHeated = nextHeated ? true : tube.wasHeatedInWaterBath;
      const nextIce = nextHeated ? false : tube.isInIceBath;
      let nextResult = tube.reactionResult;

      if (tube.hasSample && tube.lastReagent) {
        nextResult = calculateOrganicReaction(unknownCompound, tube.lastReagent, nextHeated, {
          allReagents: tube.reagentsAdded,
          isInIceBath: nextIce,
          wasCooledInIceBath: tube.wasCooledInIceBath,
          wasHeatedInWaterBath: nextWasHeated,
          isShaken: tube.hasBeenShaken,
          pouredInto: tube.pouredInto,
        });
      }

      return {
        ...tube,
        isHeatedInWaterBath: nextHeated,
        wasHeatedInWaterBath: nextWasHeated,
        isInIceBath: nextIce,
        reactionResult: nextResult,
      };
    });
  };

  // Chill active tube in ice bath (0°C–5°C)
  const handleToggleIceBath = () => {
    updateActiveTube((tube) => {
      const nextIce = !tube.isInIceBath;
      const nextWasCooled = nextIce ? true : tube.wasCooledInIceBath;
      const nextHeated = nextIce ? false : tube.isHeatedInWaterBath;
      let nextResult = tube.reactionResult;

      if (tube.hasSample && tube.lastReagent) {
        nextResult = calculateOrganicReaction(unknownCompound, tube.lastReagent, nextHeated, {
          allReagents: tube.reagentsAdded,
          isInIceBath: nextIce,
          wasCooledInIceBath: nextWasCooled,
          wasHeatedInWaterBath: tube.wasHeatedInWaterBath,
          isShaken: tube.hasBeenShaken,
          pouredInto: tube.pouredInto,
        });
      }

      return {
        ...tube,
        isInIceBath: nextIce,
        wasCooledInIceBath: nextWasCooled,
        isHeatedInWaterBath: nextHeated,
        reactionResult: nextResult,
      };
    });
  };

  // Cool tube back to room temperature
  const handleCoolToRoomTemp = () => {
    updateActiveTube((tube) => {
      let nextResult = tube.reactionResult;
      if (tube.hasSample && tube.lastReagent) {
        nextResult = calculateOrganicReaction(unknownCompound, tube.lastReagent, false, {
          allReagents: tube.reagentsAdded,
          isInIceBath: false,
          wasCooledInIceBath: tube.wasCooledInIceBath,
          wasHeatedInWaterBath: tube.wasHeatedInWaterBath,
          isShaken: tube.hasBeenShaken,
          pouredInto: tube.pouredInto,
        });
      }

      return {
        ...tube,
        isHeatedInWaterBath: false,
        isInIceBath: false,
        reactionResult: nextResult,
      };
    });
  };

  // Shake tube thoroughly (vibration animation and unsaturation color discharge)
  const handleShakeActiveTube = () => {
    updateActiveTube((tube) => ({
      ...tube,
      isShaking: true,
      hasBeenShaken: true,
    }));

    setTimeout(() => {
      updateActiveTube((tube) => {
        let nextResult = tube.reactionResult;
        if (tube.hasSample && tube.lastReagent) {
          nextResult = calculateOrganicReaction(
            unknownCompound,
            tube.lastReagent,
            tube.isHeatedInWaterBath,
            {
              allReagents: tube.reagentsAdded,
              isInIceBath: tube.isInIceBath,
              wasCooledInIceBath: tube.wasCooledInIceBath,
              wasHeatedInWaterBath: tube.wasHeatedInWaterBath,
              isShaken: true,
              pouredInto: tube.pouredInto,
            }
          );
        }
        return {
          ...tube,
          isShaking: false,
          hasBeenShaken: true,
          reactionResult: nextResult,
        };
      });
    }, 1200);
  };

  // Pour cooled contents into container (for esterification confirmation or phthalein dye test)
  const handlePourInto = (destination: "water" | "na2co3" | "naoh") => {
    updateActiveTube((tube) => {
      const nextResult = tube.hasSample && tube.lastReagent
        ? calculateOrganicReaction(
            unknownCompound,
            tube.lastReagent,
            tube.isHeatedInWaterBath,
            {
              allReagents: tube.reagentsAdded,
              isInIceBath: tube.isInIceBath,
              wasCooledInIceBath: tube.wasCooledInIceBath,
              wasHeatedInWaterBath: tube.wasHeatedInWaterBath,
              isShaken: tube.hasBeenShaken,
              pouredInto: destination,
            }
          )
        : tube.reactionResult;

      return {
        ...tube,
        pouredInto: destination,
        reactionResult: nextResult,
      };
    });
  };

  // Compute fill percentage for active tube
  const reagentCount = Object.values(activeTube.reagentsAdded || {}).reduce((a, b) => a + b, 0);
  const fillPercentage = Math.min(
    (activeTube.hasSample ? 25 : 0) +
      reagentCount * 18 +
      (activeTube.pouredInto ? 20 : 0),
    90
  );

  // Filtered reagents based on selected category
  const filteredReagents = useMemo(() => {
    if (selectedCategory === "All") return ORGANIC_REAGENTS;
    if (selectedCategory === "Carbonyl & Unsaturation") {
      return ORGANIC_REAGENTS.filter((r) =>
        ["2_4_dnp", "tollens", "fehlings", "iodoform", "ccl4", "bromine_water"].includes(r.id)
      );
    }
    if (selectedCategory === "Acids & Esters") {
      return ORGANIC_REAGENTS.filter((r) =>
        ["nahco3", "neutral_fecl3", "ethanol", "conc_h2so4_org"].includes(r.id)
      );
    }
    if (selectedCategory === "Amines & Diazotisation") {
      return ORGANIC_REAGENTS.filter((r) =>
        ["dil_hcl_org", "nano2_sol", "beta_naphthol_alkaline", "chcl3", "alcoholic_koh"].includes(r.id)
      );
    }
    if (selectedCategory === "Alcohols & Phenols") {
      return ORGANIC_REAGENTS.filter((r) =>
        [
          "phthalic_anhydride",
          "conc_h2so4_org",
          "naoh_sol",
          "neutral_fecl3",
          "bromine_water",
          "lucas",
          "ceric_ammonium_nitrate",
          "litmus_blue",
          "litmus_red",
        ].includes(r.id)
      );
    }
    return ORGANIC_REAGENTS;
  }, [selectedCategory]);

  return (
    <div className="space-y-6">
      {/* Top Section Header & Silent Reset */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-zinc-950 p-4 rounded-2xl border border-zinc-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
            <FlaskConical className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>Section 3: Organic Functional Group Tests</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-emerald-400 border border-zinc-700">
                FUNCTIONAL GROUP DETECTION
              </span>
            </h2>
            <p className="text-[11px] font-mono text-zinc-400">
              Systematically identify the functional group (aldehyde, ketone, carboxylic acid, alcohol, phenol, amine)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetSession}
          className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-mono rounded-xl border border-zinc-700 flex items-center gap-2 transition active:scale-95"
          title="Silently assigns a new random unknown organic compound"
        >
          <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
          <span>Reset Unknown Organic (Silent)</span>
        </button>
      </div>

      {/* Main Bench Layout: Unknown Sample + Multi-Tube Rack + Reagents */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ── LEFT: SAMPLE JAR & MULTI-TUBE WORKSTATION (7 cols) ───── */}
        <div className="lg:col-span-7 space-y-4">
          {/* Unknown Organic Sample Station */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3 border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Unknown Organic Sample Container</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                Sample Bottle #OG-{(sessionSeed % 47) + 1}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Bottle SVG */}
              <div className="flex flex-col items-center p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl w-44 flex-shrink-0">
                <svg width="60" height="75" viewBox="0 0 60 75" className="overflow-visible">
                  <rect x="18" y="0" width="24" height="12" rx="2" fill="#71717a" stroke="#3f3f46" strokeWidth="1" />
                  <path
                    d="M 8 12 L 52 12 L 52 70 A 5 5 0 0 1 47 75 L 13 75 A 5 5 0 0 1 8 70 Z"
                    fill="#18181b"
                    stroke="#52525b"
                    strokeWidth="1.5"
                  />
                  {/* Organic liquid / solid inside bottle */}
                  <path
                    d="M 11 36 Q 30 32 49 36 L 49 72 L 11 72 Z"
                    fill={unknownCompound.color}
                    fillOpacity="0.85"
                  />
                </svg>
                <div className="text-[10px] font-mono text-zinc-300 font-bold mt-1 text-center">
                  Unknown Organic
                </div>
                <div className="text-[9px] font-mono text-zinc-400 text-center capitalize">
                  {unknownCompound.physicalState.replace("_", " ")}
                </div>
              </div>

              {/* Physical Observation & Transfer Controls */}
              <div className="flex-1 space-y-2.5 w-full">
                <div className="p-2.5 bg-zinc-900/90 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 space-y-1">
                  <div>
                    <span className="text-emerald-400 font-semibold">Appearance: </span>
                    <span>{unknownCompound.appearanceDescription}</span>
                  </div>
                  <div>
                    <span className="text-emerald-400 font-semibold">Odor Note: </span>
                    <span>{unknownCompound.smellDescription}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddSample}
                  className="w-full py-2 px-3 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-black text-xs font-mono font-bold rounded-lg transition flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Transfer Fresh Aliquot (~1 mL) to {activeTube.label}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Test Tube Rack & Boiling Water Bath Arena */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider">
                  Organic Test Tube Rack
                </span>
                <button
                  type="button"
                  onClick={handleAddNewTube}
                  className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-mono rounded border border-zinc-700 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Clean Tube</span>
                </button>
              </div>

              {/* Tubes selector tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                {tubes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTubeId(t.id)}
                    className={`px-2.5 py-1 text-xs font-mono rounded-md border transition ${
                      activeTubeId === t.id
                        ? "bg-emerald-500 text-black font-bold border-emerald-400 shadow-sm"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800"
                    }`}
                  >
                    {t.label} {t.hasSample ? "•" : ""}
                  </button>
                ))}
              </div>
            </div>

            {/* Test Tube Center Arena */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-8 py-2">
              {/* Active Test Tube Render */}
              <div className="flex flex-col items-center">
                <ChemicalTestTube
                  fillPercentage={fillPercentage}
                  liquidColor={activeTube.reactionResult?.liquidColor || "rgba(255,255,255,0.1)"}
                  liquidOpacity={activeTube.reactionResult?.liquidOpacity || 0.25}
                  precipitateColor={activeTube.reactionResult?.precipitateColor}
                  precipitateType={activeTube.reactionResult?.precipitateTexture}
                  hasSilverMirror={activeTube.reactionResult?.hasSilverMirror}
                  hasEffervescence={activeTube.reactionResult?.hasEffervescence}
                  bubbleRate={7}
                  isHeating={activeTube.isHeatedInWaterBath}
                  hasDrySolid={activeTube.hasSample && unknownCompound.physicalState === "crystalline_solid" && !activeTube.lastReagent}
                  drySolidColor={unknownCompound.color}
                  litmusPaper={activeTube.litmusPaper}
                  isShaking={activeTube.isShaking}
                  hasSeparateLayer={activeTube.reactionResult?.hasSeparateLayer}
                  layerType={activeTube.reactionResult?.layerType}
                  hasFoulOdor={activeTube.reactionResult?.hasFoulOdorWarning}
                  tubeLabel={`${activeTube.label} (Active)`}
                  isSelected={true}
                />
              </div>

              {/* Apparatus Operations */}
              <div className="flex-1 space-y-2.5 w-full max-w-xs">
                <div className="text-[11px] font-mono text-zinc-400 uppercase font-bold flex items-center justify-between">
                  <span>Apparatus Operations</span>
                  <span className="text-[10px] text-zinc-500 font-normal">
                    {activeTube.isHeatedInWaterBath
                      ? "Hot (~90°C)"
                      : activeTube.isInIceBath
                      ? "Ice Cold (<5°C)"
                      : "Room Temp (~25°C)"}
                  </span>
                </div>

                {/* Hot Water Bath Station Toggle */}
                <button
                  type="button"
                  onClick={handleToggleWaterBath}
                  className={`w-full py-2 px-3 text-xs font-mono rounded-xl border transition flex items-center justify-between active:scale-95 ${
                    activeTube.isHeatedInWaterBath
                      ? "bg-rose-600 border-rose-500 text-white animate-pulse shadow-lg shadow-rose-900/40"
                      : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span>
                      {activeTube.isHeatedInWaterBath
                        ? "Remove from Water Bath"
                        : "Boiling Water Bath (~90°C)"}
                    </span>
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-bold">
                    {activeTube.isHeatedInWaterBath ? "IN BATH" : "Off"}
                  </span>
                </button>

                {/* Ice Bath Station Toggle (0°C–5°C) */}
                <button
                  type="button"
                  onClick={handleToggleIceBath}
                  className={`w-full py-2 px-3 text-xs font-mono rounded-xl border transition flex items-center justify-between active:scale-95 ${
                    activeTube.isInIceBath
                      ? "bg-cyan-600 border-cyan-400 text-white shadow-lg shadow-cyan-900/40"
                      : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Snowflake className="w-4 h-4 text-cyan-300" />
                    <span>
                      {activeTube.isInIceBath
                        ? "Remove from Ice Bath"
                        : "Ice Bath (0°C–5°C)"}
                    </span>
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-bold">
                    {activeTube.isInIceBath ? "CHILLING" : "Off"}
                  </span>
                </button>

                {/* Cool to Room Temp (when heated or iced) */}
                {(activeTube.isHeatedInWaterBath || activeTube.isInIceBath) && (
                  <button
                    type="button"
                    onClick={handleCoolToRoomTemp}
                    className="w-full py-1.5 px-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono rounded-xl border border-zinc-700 flex items-center justify-center gap-1.5 transition"
                  >
                    <span>Cool Tube to Room Temperature</span>
                  </button>
                )}

                {/* Shake Tube Thoroughly (Unsaturation test / Mixing) */}
                <button
                  type="button"
                  onClick={handleShakeActiveTube}
                  disabled={activeTube.isShaking || (!activeTube.hasSample && Object.keys(activeTube.reagentsAdded).length === 0)}
                  className={`w-full py-2 px-3 text-xs font-mono rounded-xl border transition flex items-center justify-center gap-2 active:scale-95 ${
                    activeTube.isShaking
                      ? "bg-amber-600 text-white border-amber-500 animate-bounce"
                      : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"
                  }`}
                >
                  <Activity className={`w-3.5 h-3.5 text-amber-400 ${activeTube.isShaking ? "animate-spin" : ""}`} />
                  <span>{activeTube.isShaking ? "Shaking Vigorously..." : "Shake Tube Thoroughly"}</span>
                </button>

                {/* Pour Out Actions (for Esterification & Phthalein Dye Test) */}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePourInto("water")}
                    className={`p-2 text-[10px] font-mono rounded-lg border flex flex-col items-center text-center gap-1 transition ${
                      activeTube.pouredInto === "water"
                        ? "bg-cyan-950/60 border-cyan-500 text-cyan-200"
                        : "bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                    }`}
                    title="Pour tube contents into cold water to observe fruity ester layer/smell"
                  >
                    <Layers className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Into Water</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePourInto("na2co3")}
                    className={`p-2 text-[10px] font-mono rounded-lg border flex flex-col items-center text-center gap-1 transition ${
                      activeTube.pouredInto === "na2co3"
                        ? "bg-emerald-950/60 border-emerald-500 text-emerald-200"
                        : "bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                    }`}
                    title="Pour into 5% Na2CO3 to neutralize acid and detect ester layer"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Into Na₂CO₃</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePourInto("naoh")}
                    className={`p-2 text-[10px] font-mono rounded-lg border flex flex-col items-center text-center gap-1 transition ${
                      activeTube.pouredInto === "naoh"
                        ? "bg-rose-950/60 border-rose-500 text-rose-200"
                        : "bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                    }`}
                    title="Pour into dilute NaOH solution to observe alkaline phthalein dye color"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                    <span>Into Dil. NaOH</span>
                  </button>
                </div>

                {/* Clean / Delete Tube */}
                <button
                  type="button"
                  onClick={handleDeleteActiveTube}
                  className="w-full py-1.5 px-3 bg-zinc-900/80 hover:bg-rose-950/60 hover:text-rose-300 text-zinc-400 text-xs font-mono rounded-lg border border-zinc-800/80 flex items-center justify-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Discard {activeTube.label}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: REAGENTS RACK & SENSORY PHENOMENA (5 cols) ──────── */}
        <div className="lg:col-span-5 space-y-4">
          {/* Organic Reagent Shelf */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Droplet className="w-4 h-4 text-emerald-400" />
                <span>Diagnostic Reagent Shelf</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400">
                {filteredReagents.length} Reagents
              </span>
            </div>

            {/* Category Filter Bar */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {(["All", "Carbonyl & Unsaturation", "Acids & Esters", "Amines & Diazotisation", "Alcohols & Phenols"] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-mono transition ${
                      selectedCategory === cat
                        ? "bg-emerald-500 text-black font-bold shadow-sm"
                        : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <p className="text-[11px] font-mono text-zinc-400 leading-relaxed">
              Use a fresh test tube for each test. Add chosen reagent into the sample aliquot to observe diagnostic outcomes.
            </p>

            {/* Reagents Grid */}
            <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
              {filteredReagents.map((reagent) => {
                const isCurrent = activeTube.lastReagent === reagent.id;
                const timesAdded = activeTube.reagentsAdded[reagent.id] || 0;
                return (
                  <button
                    key={reagent.id}
                    type="button"
                    onClick={() => handleAddReagent(reagent.id)}
                    className={`p-2.5 rounded-xl border text-left font-mono transition flex flex-col justify-between gap-1 relative ${
                      isCurrent
                        ? "bg-emerald-950/50 border-emerald-500 text-white shadow-md scale-[1.01]"
                        : "bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight truncate flex items-center justify-between">
                      <span className="truncate">{reagent.commonLabel}</span>
                      {timesAdded > 0 && (
                        <span className="ml-1 text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                          ×{timesAdded}
                        </span>
                      )}
                    </div>
                    <div className="text-[9px] text-zinc-400 truncate">
                      {reagent.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Observable Sensory Phenomenon Card */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-2">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <Eye className="w-4 h-4 text-emerald-400" />
                <span>Observable Phenomena ({activeTube.label})</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-500">NO LABELS</span>
            </div>

            <div className="min-h-24 p-3 bg-zinc-900/70 border border-zinc-800 rounded-xl font-mono text-xs text-zinc-300 leading-relaxed flex items-start gap-2">
              {activeTube.reactionResult ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0 animate-ping" />
                  <div>{activeTube.reactionResult.sensoryDescription}</div>
                </>
              ) : (
                <div className="text-zinc-500 italic">
                  No reagent added yet. Transfer unknown sample and select a diagnostic reagent to observe behavior.
                </div>
              )}
            </div>

            <div className="text-[10px] font-mono text-zinc-500">
              Note: Functional group identities and reaction mechanisms are never disclosed. All deductions must be recorded in your observation sheet.
            </div>
          </div>

          {/* ── VERIFY YOUR ANSWER (STUDENT SELF-CHECK) ────────────────── */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Verify Your Answer</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-500">
                Self-Check
              </span>
            </div>

            <p className="text-[11px] font-mono text-zinc-400">
              Type what you think the unknown organic compound or functional group is to verify your deduction:
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCheckDeduction();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={deductionInput}
                onChange={(e) => {
                  setDeductionInput(e.target.value);
                  if (deductionResult.status !== "empty") {
                    setDeductionResult({ status: "empty", message: "" });
                  }
                }}
                placeholder="e.g. Benzaldehyde, Aldehyde, -CHO, Acetone, Phenol, Acetic acid..."
                className="flex-1 bg-zinc-900 border border-zinc-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 outline-none transition"
              />
              <button
                type="submit"
                disabled={!deductionInput.trim()}
                className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center gap-1.5 ${
                  deductionInput.trim()
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 active:scale-95"
                    : "bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed"
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>Check</span>
              </button>
            </form>

            {/* Feedback Banner */}
            {deductionResult.status !== "empty" && (
              <div
                className={`p-3 rounded-xl border text-xs font-mono transition-all flex items-start gap-2.5 ${
                  deductionResult.status === "correct"
                    ? "bg-emerald-950/50 border-emerald-500/60 text-emerald-200"
                    : deductionResult.status === "partial"
                    ? "bg-amber-950/40 border-amber-500/60 text-amber-200"
                    : "bg-rose-950/40 border-rose-500/60 text-rose-200"
                }`}
              >
                {deductionResult.status === "correct" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                ) : deductionResult.status === "partial" ? (
                  <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1 leading-relaxed">
                  {deductionResult.message}
                </div>
              </div>
            )}

            {/* Reveal Answer Option */}
            <div className="pt-1 flex items-center justify-between border-t border-zinc-800/60 text-[10px] font-mono">
              {!hasRevealedAnswer ? (
                <button
                  type="button"
                  onClick={() => setHasRevealedAnswer(true)}
                  className="text-zinc-500 hover:text-amber-400 underline transition"
                >
                  Stuck? Reveal unknown compound identity
                </button>
              ) : (
                <div className="p-2.5 bg-zinc-900 border border-zinc-700 rounded-xl w-full text-zinc-300 space-y-1">
                  <div className="text-amber-400 font-bold flex items-center justify-between">
                    <span>Revealed Compound Identity:</span>
                    <button
                      type="button"
                      onClick={() => setHasRevealedAnswer(false)}
                      className="text-[9px] text-zinc-400 hover:text-zinc-200"
                    >
                      Hide
                    </button>
                  </div>
                  <div className="text-xs">
                    Functional Group:{" "}
                    <span className="text-white font-bold">
                      {ORGANIC_DETAILS[unknownCompound.id]?.groupFormatted || unknownCompound.group}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Representative Compound:{" "}
                    <span className="text-emerald-400 font-semibold">
                      {ORGANIC_DETAILS[unknownCompound.id]?.name}
                    </span>{" "}
                    <span className="text-zinc-500">
                      ({ORGANIC_DETAILS[unknownCompound.id]?.structuralFormula})
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-400 pt-0.5 border-t border-zinc-800">
                    Key Confirmatory:{" "}
                    <span className="text-cyan-300">
                      {ORGANIC_DETAILS[unknownCompound.id]?.confirmatoryTests}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Check Your Equation Card */}
          <EquationCheckCard
            section="organic"
            unlockedId={deductionResult.status === "correct" || hasRevealedAnswer ? unknownCompound.id : null}
          />
        </div>
      </div>

      {/* ── STUDENT OBSERVATION SHEET ───────────────────────────────── */}
      <ChemistryNotebookTable
        tableName="Organic Analysis Student Observation & Inference Sheet"
        initialColumns={["Test / Reagent Added", "Observation (Precipitate / Color / Mirror / Gas)", "Inference"]}
        initialRows={5}
        hintText="Record your manual observations (Unsaturation, 2,4-DNP, Tollens, Fehling, Iodoform, NaHCO3, Esterification, Carbylamine, Diazotisation, NaOH solubility, Litmus, etc.) and deduced functional group."
      />
    </div>
  );
}
