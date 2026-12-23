"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  SaltDefinition,
  SALT_DATABASE,
  SALT_REAGENTS,
  SaltReagentId,
  calculateSaltReaction,
  WetReactionResult,
  SALT_DETAILS,
  checkSaltAnswer,
  SaltCheckResult,
  getUnknownSaltFromSeed,
} from "./chemistryData";
import ChemicalTestTube from "./ChemicalTestTube";
import FlameTestView from "./FlameTestView";
import ChemistryNotebookTable from "./ChemistryNotebookTable";
import EquationCheckCard from "./EquationCheckCard";
import {
  EquationQuestionItem,
  SaltReactionContext,
  SaltReactionEvent,
  SaltReactionId,
  buildSaltEquationQuestion,
  getCompleteVivaQuestionsForSalt,
} from "./saltEquationBank";
import {
  FlaskConical,
  Flame,
  Droplet,
  RotateCcw,
  Sparkles,
  Eye,
  AlertCircle,
  Wind,
  Layers,
  Wand2,
  CheckCircle2,
  XCircle,
  Check,
} from "lucide-react";

interface TubeState {
  id: number;
  hasSalt: boolean;
  solvent: "none" | "water" | "dil_hcl";
  isDissolved: boolean;
  reagentsAdded: Record<SaltReagentId, number>; // reagentId -> drop count
  isHeating: boolean;
  wasHeated?: boolean;
  isScratched: boolean;
  limeWaterStage: 0 | 1 | 2; // 0=none, 1=milky, 2=cleared
  glassRodFumes?: "none" | "nh4cl_fumes";
  lastReagent?: SaltReagentId;
  reactionResult?: WetReactionResult;
}

interface SaltAnalysisWorkbenchProps {
  sessionSeed: number;
  onResetSession: () => void;
}

export default function SaltAnalysisWorkbench({
  sessionSeed,
  onResetSession,
}: SaltAnalysisWorkbenchProps) {
  // Select unknown salt based on seed (weighted distribution prioritizing Pb, Sr, Ba, NO3, CH3COO, etc.)
  const unknownSalt: SaltDefinition = useMemo(() => {
    return getUnknownSaltFromSeed(sessionSeed);
  }, [sessionSeed]);

  // Active tubes in the rack (4 tubes to allow keeping OS in Tube 1 and testing portions in 2, 3, 4)
  const [tubes, setTubes] = useState<TubeState[]>([
    {
      id: 1,
      hasSalt: false,
      solvent: "none",
      isDissolved: false,
      reagentsAdded: {} as any,
      isHeating: false,
      isScratched: false,
      limeWaterStage: 0,
    },
    {
      id: 2,
      hasSalt: false,
      solvent: "none",
      isDissolved: false,
      reagentsAdded: {} as any,
      isHeating: false,
      isScratched: false,
      limeWaterStage: 0,
    },
    {
      id: 3,
      hasSalt: false,
      solvent: "none",
      isDissolved: false,
      reagentsAdded: {} as any,
      isHeating: false,
      isScratched: false,
      limeWaterStage: 0,
    },
    {
      id: 4,
      hasSalt: false,
      solvent: "none",
      isDissolved: false,
      reagentsAdded: {} as any,
      isHeating: false,
      isScratched: false,
      limeWaterStage: 0,
    },
  ]);
  const [activeTubeId, setActiveTubeId] = useState<number>(1);
  const [showFlameTest, setShowFlameTest] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | "Solvents & Acids" | "Group Reagents" | "Confirmatory"
  >("All");

  // Salt Deduction & Answer Checker State
  const [deductionInput, setDeductionInput] = useState<string>("");
  const [deductionResult, setDeductionResult] = useState<SaltCheckResult>({
    status: "empty",
    message: "",
  });
  const [hasRevealedAnswer, setHasRevealedAnswer] = useState<boolean>(false);

  // Observed Chemical Reaction Events for Mode A (Equation Practice)
  const [observedEvents, setObservedEvents] = useState<SaltReactionEvent[]>([]);

  // Reset deduction and equation practice state when session seed changes
  useEffect(() => {
    setDeductionInput("");
    setDeductionResult({ status: "empty", message: "" });
    setHasRevealedAnswer(false);
    setObservedEvents([]);
  }, [sessionSeed]);

  const recordTriggeredReactions = (
    tubeId: number,
    reactions?: { reactionId: SaltReactionId; context?: SaltReactionContext }[]
  ) => {
    if (!reactions || reactions.length === 0) return;
    setObservedEvents((prev) => {
      const next = [...prev];
      for (const item of reactions) {
        const q = buildSaltEquationQuestion(
          item.reactionId,
          unknownSalt,
          item.context || {},
          "observed"
        );
        if (!q) continue;
        // Deduplicate by canonical question key while preserving distinct stages/contexts
        if (!next.some((e) => e.key === q.key)) {
          next.push({
            uid: `${q.key}::${tubeId}::${next.length}`,
            key: q.key,
            reactionId: item.reactionId,
            tubeId,
            saltId: unknownSalt.id,
            context: item.context || {},
          });
        }
      }
      return next;
    });
  };

  const observedEquationQuestions: EquationQuestionItem[] = useMemo(() => {
    const out: EquationQuestionItem[] = [];
    for (const ev of observedEvents) {
      const q = buildSaltEquationQuestion(ev.reactionId, unknownSalt, ev.context, "observed");
      if (q && !out.some((x) => x.key === q.key)) {
        out.push(q);
      }
    }
    return out;
  }, [observedEvents, unknownSalt]);

  const vivaEquationQuestions: EquationQuestionItem[] = useMemo(
    () => getCompleteVivaQuestionsForSalt(unknownSalt),
    [unknownSalt]
  );

  const canAccessVivaMode = deductionResult.status === "correct" || hasRevealedAnswer;

  const handleCheckDeduction = () => {
    const result = checkSaltAnswer(deductionInput, unknownSalt);
    setDeductionResult(result);
  };

  const activeTube = tubes.find((t) => t.id === activeTubeId) || tubes[0];

  // Update active tube helper
  const updateActiveTube = (updater: (tube: TubeState) => TubeState) => {
    setTubes((prev) =>
      prev.map((t) => (t.id === activeTubeId ? updater(t) : t))
    );
  };

  // Add salt pinch to active tube
  const handleAddSalt = () => {
    let nextResult = activeTube.reactionResult;
    if (activeTube.solvent !== "none" || activeTube.lastReagent) {
      nextResult = calculateSaltReaction(
        unknownSalt,
        activeTube.lastReagent || (activeTube.solvent === "water" ? "distilled_water" : "dil_hcl"),
        activeTube.reagentsAdded[activeTube.lastReagent || "distilled_water"] || 1,
        activeTube.solvent === "water",
        activeTube.isHeating,
        {
          solvent: activeTube.solvent,
          isScratched: activeTube.isScratched,
          allReagents: activeTube.reagentsAdded,
        }
      );
      recordTriggeredReactions(activeTube.id, nextResult.triggeredReactions);
    }
    updateActiveTube((tube) => ({
      ...tube,
      hasSalt: true,
      reactionResult: nextResult,
    }));
  };

  // Add solvent (Distilled Water or Dilute HCl)
  const handleAddSolvent = (chosenSolvent: "water" | "dil_hcl") => {
    const reagentKey: SaltReagentId = chosenSolvent === "water" ? "distilled_water" : "dil_hcl";
    const nextReagents = {
      ...activeTube.reagentsAdded,
      [reagentKey]: (activeTube.reagentsAdded[reagentKey] || 0) + 1,
    };

    const willDissolve =
      (chosenSolvent === "dil_hcl" && unknownSalt.id !== "PbCH3COO2") ||
      (chosenSolvent === "water" && unknownSalt.solubilityInWater === "very_soluble");

    const result: WetReactionResult = activeTube.hasSalt
      ? calculateSaltReaction(
          unknownSalt,
          reagentKey,
          1,
          chosenSolvent === "water",
          activeTube.isHeating,
          {
            solvent: chosenSolvent,
            isScratched: activeTube.isScratched,
            allReagents: nextReagents,
          }
        )
      : {
          liquidColor: chosenSolvent === "water" ? "rgba(224, 242, 254, 0.2)" : "rgba(255, 255, 255, 0.08)",
          liquidOpacity: 0.25,
          hasEffervescence: false,
          sensoryDescription: `${
            chosenSolvent === "water" ? "Distilled water" : "Dilute HCl"
          } added to empty tube. Add salt pinch to observe solubility and reaction.`,
        };

    if (activeTube.hasSalt) {
      recordTriggeredReactions(activeTube.id, result.triggeredReactions);
    }

    updateActiveTube((tube) => ({
      ...tube,
      solvent: chosenSolvent,
      isDissolved: willDissolve,
      reagentsAdded: nextReagents,
      lastReagent: reagentKey,
      reactionResult: result,
    }));
  };

  // Add drop of selected reagent to active tube
  const handleAddReagentDrop = (reagentId: SaltReagentId) => {
    const currentCount = activeTube.reagentsAdded[reagentId] || 0;
    const nextCount = currentCount + 1;
    const nextReagents = { ...activeTube.reagentsAdded, [reagentId]: nextCount };

    const result: WetReactionResult = activeTube.hasSalt
      ? calculateSaltReaction(
          unknownSalt,
          reagentId,
          nextCount,
          activeTube.solvent === "water",
          activeTube.isHeating,
          {
            solvent: activeTube.solvent,
            isScratched: activeTube.isScratched,
            allReagents: nextReagents,
          }
        )
      : {
          liquidColor: "rgba(255, 255, 255, 0.1)",
          liquidOpacity: 0.2,
          hasEffervescence: false,
          sensoryDescription:
            "Reagent added to empty tube. (Add unknown salt pinch to observe chemical reaction).",
        };

    if (activeTube.hasSalt) {
      recordTriggeredReactions(activeTube.id, result.triggeredReactions);
    }

    updateActiveTube((tube) => ({
      ...tube,
      reagentsAdded: nextReagents,
      lastReagent: reagentId,
      reactionResult: result,
    }));
  };

  // Toggle heating over Bunsen flame
  const handleToggleHeating = () => {
    const nextHeating = !activeTube.isHeating;
    const nextWasHeated = activeTube.wasHeated || nextHeating;
    let nextResult = activeTube.reactionResult;

    if (activeTube.hasSalt) {
      if (activeTube.solvent === "none" && Object.keys(activeTube.reagentsAdded).length === 0) {
        // Dry heating test!
        nextResult = {
          liquidColor: "transparent",
          liquidOpacity: 0,
          hasEffervescence: !!unknownSalt.dryHeating.sublimation || !!unknownSalt.dryHeating.gasColor,
          sensoryDescription: unknownSalt.dryHeating.sensoryDescription,
        };
      } else if (activeTube.lastReagent) {
        nextResult = calculateSaltReaction(
          unknownSalt,
          activeTube.lastReagent,
          activeTube.reagentsAdded[activeTube.lastReagent] || 1,
          activeTube.solvent === "water",
          nextHeating,
          {
            solvent: activeTube.solvent,
            isScratched: activeTube.isScratched,
            allReagents: activeTube.reagentsAdded,
          }
        );
        recordTriggeredReactions(activeTube.id, nextResult.triggeredReactions);
      }
    }

    updateActiveTube((tube) => ({
      ...tube,
      isHeating: nextHeating,
      wasHeated: nextWasHeated,
      reactionResult: nextResult,
    }));
  };

  // Cool tube under running tap water (crucial for PbCl2 recrystallization and PbI2 golden rain)
  const handleCoolTube = () => {
    updateActiveTube((tube) => {
      const nextResult =
        tube.hasSalt && tube.lastReagent
          ? calculateSaltReaction(
              unknownSalt,
              tube.lastReagent,
              tube.reagentsAdded[tube.lastReagent] || 1,
              tube.solvent === "water",
              false,
              {
                solvent: tube.solvent,
                isScratched: tube.isScratched,
                allReagents: tube.reagentsAdded,
                hasCooled: true,
              }
            )
          : tube.reactionResult;

      return {
        ...tube,
        isHeating: false,
        wasHeated: true,
        reactionResult: nextResult,
      };
    });
  };

  // Scratch tube inner walls with glass rod (crucial for SrSO4 and Mg(NH4)PO4)
  const handleScratchWalls = () => {
    const nextResult =
      activeTube.hasSalt && activeTube.lastReagent
        ? calculateSaltReaction(
            unknownSalt,
            activeTube.lastReagent,
            activeTube.reagentsAdded[activeTube.lastReagent] || 1,
            activeTube.solvent === "water",
            activeTube.isHeating,
            {
              solvent: activeTube.solvent,
              isScratched: true,
              allReagents: activeTube.reagentsAdded,
            }
          )
        : activeTube.reactionResult;

    if (activeTube.hasSalt && nextResult?.triggeredReactions) {
      recordTriggeredReactions(activeTube.id, nextResult.triggeredReactions);
    }

    updateActiveTube((tube) => ({
      ...tube,
      isScratched: true,
      reactionResult: nextResult,
    }));
  };

  // Pass evolved gas to lime water (supports initial milky + excess CO2 clear)
  const handlePassGasLimeWater = () => {
    const currentStage = activeTube.limeWaterStage;
    const nextStage: 0 | 1 | 2 = currentStage === 0 ? 1 : currentStage === 1 ? 2 : 1;

    let description = "";
    if (unknownSalt.anion === "CO3_2-") {
      if (nextStage === 1) {
        description =
          "Gas passed through delivery tube into fresh lime water: Clear lime water turns visibly milky and cloudy-turbid due to formation of a white precipitate.";
        recordTriggeredReactions(activeTube.id, [{ reactionId: "limewater_precipitation" }]);
      } else {
        description =
          "Continuing to bubble gas through the delivery tube in excess: The milky turbidity completely dissolves, leaving a crystal-clear, transparent colourless solution.";
        recordTriggeredReactions(activeTube.id, [{ reactionId: "limewater_excess_co2" }]);
      }
    } else {
      description =
        "Passing escaping gas into fresh lime water: Lime water remains completely clear with no turbidity or milkiness.";
    }

    updateActiveTube((tube) => ({
      ...tube,
      limeWaterStage: nextStage,
      reactionResult: {
        ...(tube.reactionResult || {
          liquidColor: "rgba(255, 255, 255, 0.08)",
          liquidOpacity: 0.2,
          hasEffervescence: false,
        }),
        sensoryDescription: description,
      },
    }));
  };

  // Glass rod dipped in conc. HCl held near mouth (Group 0 test)
  const handleTestConcHclGlassRod = () => {
    const isHeatingWithNaoh =
      (activeTube.isHeating && activeTube.reagentsAdded["naoh"] > 0) ||
      activeTube.lastReagent === "naoh";

    let description = "";
    if (isHeatingWithNaoh && unknownSalt.cation === "NH4+") {
      description =
        "Dense, billowing white fumes form copiously around the glass rod dipped in conc. HCl at the mouth of the tube. Moist red litmus paper turns blue.";
      recordTriggeredReactions(activeTube.id, [{ reactionId: "ammonium_hcl_fumes" }]);
    } else {
      description =
        "Holding glass rod dipped in conc. HCl near the mouth: No dense white fumes produced.";
    }

    updateActiveTube((tube) => ({
      ...tube,
      glassRodFumes: isHeatingWithNaoh && unknownSalt.cation === "NH4+" ? "nh4cl_fumes" : undefined,
      reactionResult: {
        ...(tube.reactionResult || {
          liquidColor: "rgba(255, 255, 255, 0.08)",
          liquidOpacity: 0.2,
          hasEffervescence: false,
        }),
        sensoryDescription: description,
      },
    }));
  };

  // Glass rod dipped in NH4OH held near mouth (Cl- test with conc H2SO4)
  const handleTestNh4ohGlassRod = () => {
    const hasConcH2so4 =
      activeTube.reagentsAdded["conc_h2so4"] > 0 || activeTube.lastReagent === "conc_h2so4";

    let description = "";
    if (hasConcH2so4 && unknownSalt.anion === "Cl-") {
      description =
        "Dense, thick white fumes form vigorously around the glass rod moistened with NH₄OH at the mouth of the tube.";
      recordTriggeredReactions(activeTube.id, [{ reactionId: "chloride_nh4oh_fumes" }]);
    } else {
      description =
        "Holding glass rod dipped in NH₄OH near the mouth: No white fumes produced.";
    }

    updateActiveTube((tube) => ({
      ...tube,
      reactionResult: {
        ...(tube.reactionResult || {
          liquidColor: "rgba(255, 255, 255, 0.08)",
          liquidOpacity: 0.2,
          hasEffervescence: false,
        }),
        sensoryDescription: description,
      },
    }));
  };

  // Discard / clean active tube
  const handleCleanActiveTube = () => {
    updateActiveTube((tube) => ({
      id: tube.id,
      hasSalt: false,
      solvent: "none",
      isDissolved: false,
      reagentsAdded: {} as any,
      isHeating: false,
      wasHeated: false,
      isScratched: false,
      limeWaterStage: 0,
      glassRodFumes: undefined,
      lastReagent: undefined,
      reactionResult: undefined,
    }));
  };

  // Calculate visual fill volume of active tube
  const totalDrops = Object.values(activeTube.reagentsAdded).reduce((a, b) => a + b, 0);
  const fillPercentage =
    (activeTube.solvent !== "none" ? 30 : 0) +
    Math.min(totalDrops * 5, 50) +
    (activeTube.hasSalt && !activeTube.isDissolved ? 8 : activeTube.hasSalt ? 3 : 0);

  // Filtered reagents for shelf
  const filteredReagents = useMemo(() => {
    if (selectedCategory === "All") return SALT_REAGENTS;
    return SALT_REAGENTS.filter((r) => r.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="space-y-6">
      {/* Top Section Header & Silent Reset */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-zinc-950 p-4 rounded-2xl border border-zinc-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <FlaskConical className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>Section 1: Salt Analysis Workbench</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-amber-400 border border-zinc-700">
                EXAM CONDITIONS
              </span>
            </h2>
            <p className="text-[11px] font-mono text-zinc-400">
              Identify 1 Cation and 1 Anion from your school's calibrated pool. No ion labels — observe real physical reactions.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetSession}
          className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-mono rounded-xl border border-zinc-700 flex items-center gap-2 transition active:scale-95"
          title="Silently assigns a new random unknown salt from the 11 unknowns pool"
        >
          <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
          <span>Reset Unknown Salt (Silent)</span>
        </button>
      </div>

      {/* Flame Test Modal View */}
      {showFlameTest && (
        <FlameTestView salt={unknownSalt} onClose={() => setShowFlameTest(false)} />
      )}

      {/* Main Bench Layout: Apparatus + Reagents + Observation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ── LEFT COLUMN: APPARATUS & WORKBENCH STATIONS (7 cols) ───── */}
        <div className="lg:col-span-7 space-y-4">
          {/* Unknown Sample Jar & Preliminary Station */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3 border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Salt Sample & Physical Characteristics</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                Unknown Salt Specimen #{(sessionSeed % 89) + 11}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Visual Sample Jar */}
              <div className="flex flex-col items-center p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl w-44 flex-shrink-0">
                <svg width="60" height="75" viewBox="0 0 60 75" className="overflow-visible">
                  <rect x="15" y="0" width="30" height="10" rx="2" fill="#71717a" stroke="#3f3f46" strokeWidth="1" />
                  <path
                    d="M 5 10 L 55 10 L 55 70 A 5 5 0 0 1 50 75 L 10 75 A 5 5 0 0 1 5 70 Z"
                    fill="#18181b"
                    stroke="#52525b"
                    strokeWidth="1.5"
                  />
                  {/* Salt solid inside jar */}
                  <path
                    d="M 8 38 Q 30 32 52 38 L 52 72 L 8 72 Z"
                    fill={unknownSalt.appearance.color}
                    fillOpacity="0.95"
                  />
                </svg>
                <div className="text-[10px] font-mono text-zinc-300 font-bold mt-1 text-center">
                  Unknown Salt
                </div>
                <div className="text-[9px] font-mono text-zinc-400 text-center capitalize">
                  {unknownSalt.appearance.texture.replace("_", " ")}
                </div>
              </div>

              {/* Physical Observation & Flame Test Trigger */}
              <div className="flex-1 space-y-2 w-full">
                <div className="p-2.5 bg-zinc-900/90 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 space-y-1">
                  <div>
                    <span className="text-amber-400 font-semibold">Appearance: </span>
                    <span>{unknownSalt.appearance.description}</span>
                  </div>
                  <div>
                    <span className="text-amber-400 font-semibold">Odour: </span>
                    <span>{unknownSalt.appearance.odour}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFlameTest(true)}
                    className="py-2 px-3 bg-zinc-900 hover:bg-zinc-800 active:scale-95 text-zinc-200 text-xs font-mono rounded-lg border border-zinc-700 flex items-center justify-center gap-1.5 transition"
                  >
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    <span>Open Flame Test</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAddSalt}
                    className="py-2 px-3 bg-amber-500 hover:bg-amber-400 active:scale-95 text-black text-xs font-mono font-bold rounded-lg transition flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Add Salt Pinch to Tube {activeTubeId}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Active Test Tube Workstation */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>Test Tube Rack (4 Stand Tubes)</span>
              </span>
              <div className="flex items-center gap-1.5">
                {tubes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTubeId(t.id)}
                    className={`px-3 py-1 text-xs font-mono rounded-lg border transition flex items-center gap-1.5 ${
                      activeTubeId === t.id
                        ? "bg-amber-500 text-black font-bold border-amber-400 shadow-sm"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800"
                    }`}
                  >
                    <span>Tube {t.id}</span>
                    {t.hasSalt && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                    {t.isDissolved && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" title="OS Prepared" />}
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
                  liquidColor={
                    activeTube.reactionResult?.liquidColor ||
                    (activeTube.solvent === "water" && activeTube.isDissolved
                      ? unknownSalt.solutionColor
                      : "transparent")
                  }
                  liquidOpacity={activeTube.reactionResult?.liquidOpacity || 0.3}
                  precipitateColor={activeTube.reactionResult?.precipitateColor}
                  precipitateType={activeTube.reactionResult?.precipitateType}
                  hasEffervescence={activeTube.reactionResult?.hasEffervescence}
                  bubbleRate={activeTube.reactionResult?.bubbleRate || 5}
                  hasBrownRing={activeTube.reactionResult?.hasBrownRing}
                  hasVapor={activeTube.reactionResult?.hasVapor}
                  isHeating={activeTube.isHeating}
                  hasDrySolid={activeTube.hasSalt && !activeTube.isDissolved}
                  drySolidColor={unknownSalt.appearance.color}
                  tubeLabel={`Tube ${activeTubeId} ${activeTube.isDissolved ? "(O.S.)" : ""}`}
                  isSelected={true}
                />
              </div>

              {/* Workstation Actions on Active Tube */}
              <div className="flex-1 space-y-2 w-full max-w-sm">
                <div className="text-[11px] font-mono text-zinc-400 uppercase font-bold flex items-center justify-between">
                  <span>Solvent & Tube Operations</span>
                  {activeTube.isDissolved && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                      O.S. READY
                    </span>
                  )}
                </div>

                {/* Solvent Addition Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddSolvent("water")}
                    disabled={activeTube.solvent !== "none"}
                    className="py-1.5 px-2.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-zinc-200 text-xs font-mono rounded-lg border border-zinc-700 flex items-center justify-between transition"
                  >
                    <span className="flex items-center gap-1.5">
                      <Droplet className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Distilled Water</span>
                    </span>
                    <span className="text-[9px] text-zinc-400">~3 mL</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddSolvent("dil_hcl")}
                    disabled={activeTube.solvent !== "none"}
                    className="py-1.5 px-2.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-zinc-200 text-xs font-mono rounded-lg border border-zinc-700 flex items-center justify-between transition"
                  >
                    <span className="flex items-center gap-1.5">
                      <Droplet className="w-3.5 h-3.5 text-rose-400" />
                      <span>Dilute HCl</span>
                    </span>
                    <span className="text-[9px] text-zinc-400">~3 mL</span>
                  </button>
                </div>

                {/* Heat over Bunsen Burner */}
                <button
                  type="button"
                  onClick={handleToggleHeating}
                  className={`w-full py-2 px-3 text-xs font-mono rounded-lg border transition flex items-center justify-between ${
                    activeTube.isHeating
                      ? "bg-rose-600 border-rose-500 text-white animate-pulse"
                      : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    <span>{activeTube.isHeating ? "Extinguish Burner Heating" : "Heat over Bunsen Burner"}</span>
                  </span>
                  <span className="text-[10px] font-bold">{activeTube.isHeating ? "HEATING" : "Cold"}</span>
                </button>

                {/* Cool Tube under Cold Tap Water (reprecipitation / crystallization) */}
                <button
                  type="button"
                  onClick={handleCoolTube}
                  className="w-full py-1.5 px-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-mono rounded-lg border border-zinc-700 flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <Droplet className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Cool Tube under Cold Tap Water</span>
                  </span>
                  <span className="text-[10px] text-cyan-400">Cool</span>
                </button>

                {/* Scratch Inner Tube Walls (Group V/VI crystallization) */}
                <button
                  type="button"
                  onClick={handleScratchWalls}
                  className="w-full py-1.5 px-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-mono rounded-lg border border-zinc-700 flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <Wand2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Scratch Inner Tube Walls with Glass Rod</span>
                  </span>
                  <span className="text-[10px] text-zinc-400">{activeTube.isScratched ? "Scratched" : "Rod"}</span>
                </button>

                {/* Lime water delivery tube (2 stages: milky -> cleared) */}
                {activeTube.reactionResult?.hasEffervescence && (
                  <button
                    type="button"
                    onClick={handlePassGasLimeWater}
                    className="w-full py-1.5 px-3 bg-zinc-800 hover:bg-zinc-700 text-cyan-200 text-xs font-mono rounded-lg border border-cyan-800/80 flex items-center justify-between transition"
                  >
                    <span className="flex items-center gap-2">
                      <Wind className="w-3.5 h-3.5 text-cyan-300" />
                      <span>
                        {activeTube.limeWaterStage === 1
                          ? "Continue Passing Gas in Excess (CO₂)"
                          : "Pass Gas to Lime Water"}
                      </span>
                    </span>
                    <span className="text-[9px] text-cyan-400">
                      {activeTube.limeWaterStage === 1 ? "Turn Clear" : "Delivery Tube"}
                    </span>
                  </button>
                )}

                {/* Glass rod dipped in conc. HCl (for NH4+) */}
                {activeTube.isHeating && activeTube.reagentsAdded["naoh"] > 0 && (
                  <button
                    type="button"
                    onClick={handleTestConcHclGlassRod}
                    className="w-full py-1.5 px-3 bg-amber-950/60 hover:bg-amber-900/80 text-amber-200 text-xs font-mono rounded-lg border border-amber-700/80 flex items-center justify-between transition"
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Hold Glass Rod Dipped in Conc. HCl near Mouth</span>
                    </span>
                    <span className="text-[9px] text-amber-400">Group 0</span>
                  </button>
                )}

                {/* Glass rod dipped in NH4OH (for Cl-) */}
                {activeTube.reagentsAdded["conc_h2so4"] > 0 && (
                  <button
                    type="button"
                    onClick={handleTestNh4ohGlassRod}
                    className="w-full py-1.5 px-3 bg-amber-950/60 hover:bg-amber-900/80 text-amber-200 text-xs font-mono rounded-lg border border-amber-700/80 flex items-center justify-between transition"
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Hold Glass Rod Dipped in NH₄OH near Mouth</span>
                    </span>
                    <span className="text-[9px] text-amber-400">Cl⁻ Fumes</span>
                  </button>
                )}

                {/* Rinse & Discard Active Tube */}
                <button
                  type="button"
                  onClick={handleCleanActiveTube}
                  className="w-full py-1.5 px-3 bg-zinc-900 hover:bg-rose-950/60 hover:text-rose-300 text-zinc-400 text-xs font-mono rounded-lg border border-zinc-800 flex items-center justify-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rinse & Discard Active Tube {activeTubeId}</span>
                </button>
              </div>
            </div>

            {/* Lime water delivery tube observation notification */}
            {activeTube.limeWaterStage > 0 && (
              <div className="p-3 bg-zinc-900 border border-cyan-800/50 rounded-xl text-xs font-mono text-cyan-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Lime Water Test: </span>
                  <span>
                    {activeTube.limeWaterStage === 1
                      ? "Clear lime water turns visibly milky and turbid as the gas bubbles through."
                      : "On continued bubbling in excess, the milky turbidity completely dissolves, returning to a clear, colourless solution."}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT COLUMN: REAGENT DROPPERS & OBSERVATION LOG (5 cols) ─ */}
        <div className="lg:col-span-5 space-y-4">
          {/* Reagent Dropper Bottles Shelf */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Droplet className="w-4 h-4 text-cyan-400" />
                <span>Reagent Dropper Shelf</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400">
                Click to add 1 drop
              </span>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-lg text-[10px] font-mono">
              {(["All", "Solvents & Acids", "Group Reagents", "Confirmatory"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex-1 py-1 rounded transition text-center ${
                    selectedCategory === cat
                      ? "bg-zinc-800 text-amber-300 font-bold shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Reagents Grid */}
            <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {filteredReagents.map((reagent) => {
                const count = activeTube.reagentsAdded[reagent.id] || 0;
                return (
                  <button
                    key={reagent.id}
                    type="button"
                    onClick={() => handleAddReagentDrop(reagent.id)}
                    className={`p-2 rounded-xl border text-left font-mono transition flex items-center justify-between ${
                      count > 0
                        ? "bg-cyan-950/40 border-cyan-600/60 text-white"
                        : "bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate leading-tight">
                        {reagent.formula}
                      </div>
                      <div className="text-[9px] text-zinc-400 truncate">
                        {reagent.name}
                      </div>
                    </div>
                    {count > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-800/60 text-cyan-200 font-bold ml-1">
                        {count}d
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Observable Sensory Phenomenon Card */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-2">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Eye className="w-4 h-4 text-amber-400" />
                <span>Observable Phenomena (Tube {activeTubeId})</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-500">NO LABELS</span>
            </div>

            <div className="min-h-28 p-3 bg-zinc-900/70 border border-zinc-800 rounded-xl font-mono text-xs text-zinc-300 leading-relaxed flex items-start gap-2">
              {activeTube.reactionResult ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 flex-shrink-0 animate-ping" />
                  <div className="space-y-1">
                    <div>{activeTube.reactionResult.sensoryDescription}</div>
                  </div>
                </>
              ) : (
                <div className="text-zinc-500 italic">
                  No reaction yet. Add unknown salt pinch and introduce solvents or reagents from the shelf.
                </div>
              )}
            </div>

            <div className="text-[10px] font-mono text-zinc-500">
              Note: Gas names and radical identities are never labeled. Use group precipitation logic, elimination, and confirmatory tests systematically.
            </div>
          </div>

          {/* Salt Deduction & Answer Checker Box */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Verify Your Answer</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-500">
                Self-Check
              </span>
            </div>

            <p className="text-[11px] font-mono text-zinc-400">
              Type what you think the unknown salt is (formula or name) to check if your deduction is right:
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
                placeholder="e.g. NH4Cl, BaCl2, Calcium carbonate..."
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
                    : deductionResult.status === "partial_cation" ||
                      deductionResult.status === "partial_anion"
                    ? "bg-amber-950/40 border-amber-500/60 text-amber-200"
                    : "bg-rose-950/40 border-rose-500/60 text-rose-200"
                }`}
              >
                {deductionResult.status === "correct" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                ) : deductionResult.status === "partial_cation" ||
                  deductionResult.status === "partial_anion" ? (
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
                  Stuck? Reveal unknown salt identity
                </button>
              ) : (
                <div className="p-2.5 bg-zinc-900 border border-zinc-700 rounded-xl w-full text-zinc-300 space-y-1">
                  <div className="text-amber-400 font-bold flex items-center justify-between">
                    <span>Revealed Salt Identity:</span>
                    <button
                      type="button"
                      onClick={() => setHasRevealedAnswer(false)}
                      className="text-[9px] text-zinc-400 hover:text-zinc-200"
                    >
                      Hide
                    </button>
                  </div>
                  <div className="text-xs">
                    Formula:{" "}
                    <span className="text-white font-bold">
                      {SALT_DETAILS[unknownSalt.id]?.formulaFormatted || unknownSalt.formula}
                    </span>{" "}
                    ({SALT_DETAILS[unknownSalt.id]?.name || unknownSalt.id})
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Basic Radical (Cation):{" "}
                    <span className="text-emerald-400">
                      {SALT_DETAILS[unknownSalt.id]?.cationFormatted || unknownSalt.cation}
                    </span>{" "}
                    | Acid Radical (Anion):{" "}
                    <span className="text-cyan-400">
                      {SALT_DETAILS[unknownSalt.id]?.anionFormatted || unknownSalt.anion}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Chemical Equation Verification & Viva Practice Card */}
          <EquationCheckCard
            observedQuestions={observedEquationQuestions}
            vivaQuestions={vivaEquationQuestions}
            canAccessVivaMode={canAccessVivaMode}
            sessionSeed={sessionSeed}
          />
        </div>
      </div>

      {/* ── STUDENT OBSERVATION TABLE ───────────────────────────────── */}
      <ChemistryNotebookTable
        tableName="Salt Analysis Student Observation & Inference Sheet"
        initialColumns={["Test / Experiment Performed", "Observation (Color / Precipitate / Gas / Odor)", "Inference"]}
        hintText="Record your preliminary observations, flame test, group-wise elimination steps, and confirmatory tests."
      />
    </div>
  );
}
