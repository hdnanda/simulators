// Chemistry Lab Simulation Data & Reaction Engines
import type { SaltReactionContext, SaltReactionId } from "./saltEquationBank";

export type SectionId = "salt_analysis" | "redox_titration" | "organic_tests" | "biomolecule_tests";

// ============================================================================
// SECTION 1: SALT ANALYSIS DATA TYPES & REACTION RULES
// ============================================================================

export type CationId =
  | "NH4+"
  | "Ca2+"
  | "Ba2+"
  | "Sr2+"
  | "Al3+"
  | "Zn2+"
  | "Mg2+"
  | "Pb2+";

export type AnionId =
  | "CO3_2-"
  | "Cl-"
  | "Br-"
  | "NO3-"
  | "SO4_2-"
  | "CH3COO-";

export interface SaltDefinition {
  id: string;
  cation: CationId;
  anion: AnionId;
  formula: string;
  group: "0" | "I" | "II" | "III" | "IV" | "V" | "VI";
  osSolvent: "water" | "dil_hcl";
  appearance: {
    color: string;
    texture: "fine_powder" | "crystalline" | "amorphous" | "needle_crystals";
    description: string;
    odour: string;
  };
  flameTest: {
    colorDirect: string; // CSS color string
    colorCobalt: string; // View through cobalt blue glass
    description: string;
    hasFlameTest: boolean;
  };
  dryHeating: {
    gasColor?: string;
    gasSmell?: string;
    residueHot: string;
    residueCold: string;
    decrepitation: boolean;
    sublimation: boolean;
    sensoryDescription: string;
  };
  solubilityInWater: "very_soluble" | "insoluble";
  solubilityInDilHcl: "very_soluble";
  solutionColor: string;
}

export const SALT_DATABASE: SaltDefinition[] = [
  // 1. NH4Cl
  {
    id: "NH4Cl",
    cation: "NH4+",
    anion: "Cl-",
    formula: "NH4Cl",
    group: "0",
    osSolvent: "water",
    appearance: {
      color: "#f8fafc",
      texture: "crystalline",
      description: "White crystalline powder/solid with a distinct sharp ammoniacal smell.",
      odour: "Distinct ammoniacal / ammonium smell",
    },
    flameTest: {
      colorDirect: "#38bdf8",
      colorCobalt: "transparent",
      description: "No characteristic persistent flame coloration (slight faint blue/golden flicker only).",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "White",
      residueCold: "White",
      decrepitation: false,
      sublimation: true,
      sensoryDescription:
        "Dense white fumes evolve rapidly and deposit as a solid white sublimation crust on the cooler upper walls of the test tube.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 2. NH4Br
  {
    id: "NH4Br",
    cation: "NH4+",
    anion: "Br-",
    formula: "NH4Br",
    group: "0",
    osSolvent: "water",
    appearance: {
      color: "#f8fafc",
      texture: "crystalline",
      description: "White crystalline solid with a distinct sharp ammoniacal smell.",
      odour: "Distinct ammoniacal / ammonium smell",
    },
    flameTest: {
      colorDirect: "#38bdf8",
      colorCobalt: "transparent",
      description: "No characteristic persistent flame coloration.",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "Faint yellowish white",
      residueCold: "Faint yellowish white",
      decrepitation: false,
      sublimation: true,
      sensoryDescription:
        "Sublimes upon heating with dense fumes depositing as a pale whitish-yellow crust on the cooler tube walls.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 3. (NH4)2CO3
  {
    id: "NH42CO3",
    cation: "NH4+",
    anion: "CO3_2-",
    formula: "(NH4)2CO3",
    group: "0",
    osSolvent: "water",
    appearance: {
      color: "#ffffff",
      texture: "crystalline",
      description: "White crystalline solid with a strong pungent ammoniacal smell.",
      odour: "Strong ammoniacal / ammonium smell",
    },
    flameTest: {
      colorDirect: "#38bdf8",
      colorCobalt: "transparent",
      description: "No characteristic flame coloration.",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "None",
      residueCold: "None",
      decrepitation: false,
      sublimation: true,
      sensoryDescription:
        "Decomposes and sublimes completely upon heating; pungent ammoniacal fumes evolve with liquid droplets condensing on the upper tube neck, leaving virtually no residue.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 4. CaCO3
  {
    id: "CaCO3",
    cation: "Ca2+",
    anion: "CO3_2-",
    formula: "CaCO3",
    group: "V",
    osSolvent: "dil_hcl",
    appearance: {
      color: "#ffffff",
      texture: "amorphous",
      description: "White amorphous solid / chalky powder, completely odourless.",
      odour: "Odourless",
    },
    flameTest: {
      colorDirect: "#ea580c",
      colorCobalt: "#c084fc",
      description:
        "Characteristic persistent brick-red flame; flashes light violet through cobalt blue glass.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "Infusible glowing white",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Glows with a dazzling bright white luminescence in the flame (limelight effect); does not melt, leaving an infusible white residue.",
    },
    solubilityInWater: "insoluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 5. BaCl2
  {
    id: "BaCl2",
    cation: "Ba2+",
    anion: "Cl-",
    formula: "BaCl2",
    group: "V",
    osSolvent: "water",
    appearance: {
      color: "#ffffff",
      texture: "crystalline",
      description: "White crystalline solid, dense granular particles, odourless.",
      odour: "Odourless",
    },
    flameTest: {
      colorDirect: "#84cc16",
      colorCobalt: "#22c55e",
      description: "Persistent, vivid apple-green / grassy-green flame coloration.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "White",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Crackling sounds accompany the loss of water of crystallization; leaves an opaque dry white anhydrous residue.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 6. Ba(NO3)2
  {
    id: "BaNO32",
    cation: "Ba2+",
    anion: "NO3-",
    formula: "Ba(NO3)2",
    group: "V",
    osSolvent: "water",
    appearance: {
      color: "#ffffff",
      texture: "crystalline",
      description: "White crystalline solid, lustrous facets, odourless.",
      odour: "Odourless",
    },
    flameTest: {
      colorDirect: "#84cc16",
      colorCobalt: "#22c55e",
      description: "Persistent, vivid apple-green / grassy-green flame coloration.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "Yellowish white",
      residueCold: "Pale yellow-white",
      decrepitation: true,
      sublimation: false,
      sensoryDescription:
        "Sharp decrepitation (cracking) sounds on heating; on prolonged heating, faint brownish fumes evolve leaving a pale yellowish-white residue.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 7. SrCl2
  {
    id: "SrCl2",
    cation: "Sr2+",
    anion: "Cl-",
    formula: "SrCl2",
    group: "V",
    osSolvent: "water",
    appearance: {
      color: "#ffffff",
      texture: "crystalline",
      description: "White crystalline needles/granules, odourless.",
      odour: "Odourless",
    },
    flameTest: {
      colorDirect: "#e11d48",
      colorCobalt: "#be123c",
      description:
        "Intense, radiant crimson-red flame coloration; persists vividly through cobalt blue glass as purple-red.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "White porous",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Water of crystallization escapes and condenses on upper tube walls; leaves an opaque white porous residue.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 8. Al2(SO4)3
  {
    id: "Al2SO43",
    cation: "Al3+",
    anion: "SO4_2-",
    formula: "Al2(SO4)3",
    group: "III",
    osSolvent: "water",
    appearance: {
      color: "#f8fafc",
      texture: "fine_powder",
      description: "White crystalline powder / lustrous particles, odourless.",
      odour: "Odourless",
    },
    flameTest: {
      colorDirect: "#38bdf8",
      colorCobalt: "transparent",
      description: "No characteristic flame coloration.",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "White",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Swells up into a porous white mass with release of moisture; residue remains white both when hot and cold.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 9. ZnSO4
  {
    id: "ZnSO4",
    cation: "Zn2+",
    anion: "SO4_2-",
    formula: "ZnSO4",
    group: "IV",
    osSolvent: "water",
    appearance: {
      color: "#ffffff",
      texture: "needle_crystals",
      description: "Colorless to white needle-like prismatic crystals, odourless.",
      odour: "Odourless",
    },
    flameTest: {
      colorDirect: "#38bdf8",
      colorCobalt: "transparent",
      description: "No characteristic flame coloration.",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "Bright Yellow",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Water droplets condense on the upper tube neck; upon strong heating, the solid turns bright yellow when hot, and completely turns back to pure white on cooling.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 10. MgSO4
  {
    id: "MgSO4",
    cation: "Mg2+",
    anion: "SO4_2-",
    formula: "MgSO4",
    group: "VI",
    osSolvent: "water",
    appearance: {
      color: "#ffffff",
      texture: "fine_powder",
      description: "White crystalline powder / granular solid, odourless.",
      odour: "Odourless",
    },
    flameTest: {
      colorDirect: "#38bdf8",
      colorCobalt: "transparent",
      description: "No characteristic flame coloration.",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "White",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Loses water of crystallization with mild boiling sounds, leaving an opaque white mass.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 11. MgCO3
  {
    id: "MgCO3",
    cation: "Mg2+",
    anion: "CO3_2-",
    formula: "MgCO3",
    group: "VI",
    osSolvent: "dil_hcl",
    appearance: {
      color: "#ffffff",
      texture: "fine_powder",
      description:
        "White crystalline / light powder, faint ammonium-smell-adjacent notation on laboratory sheet.",
      odour: "Faint ammonium-smell-adjacent note on lab sheet",
    },
    flameTest: {
      colorDirect: "#38bdf8",
      colorCobalt: "transparent",
      description: "No characteristic flame coloration.",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "White",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription: "Does not melt; leaves an infusible white residue.",
    },
    solubilityInWater: "insoluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 12. SrCO3
  {
    id: "SrCO3",
    cation: "Sr2+",
    anion: "CO3_2-",
    formula: "SrCO3",
    group: "V",
    osSolvent: "dil_hcl",
    appearance: {
      color: "#ffffff",
      texture: "fine_powder",
      description: "White crystalline/amorphous solid powder, completely odourless.",
      odour: "Odourless",
    },
    flameTest: {
      colorDirect: "#e11d48",
      colorCobalt: "#be123c",
      description:
        "Intense, radiant crimson-red flame coloration; persists vividly through cobalt blue glass as purple-red.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "Infusible white",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Does not melt; glows faintly in the flame, leaving an infusible white residue.",
    },
    solubilityInWater: "insoluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
  // 13. Pb(CH3COO)2
  {
    id: "PbCH3COO2",
    cation: "Pb2+",
    anion: "CH3COO-",
    formula: "Pb(CH3COO)2",
    group: "I",
    osSolvent: "water",
    appearance: {
      color: "#ffffff",
      texture: "crystalline",
      description: "White crystalline solid with a faint sweetish / vinegar-like nuance.",
      odour: "Faint sweetish, faint vinegar-like note",
    },
    flameTest: {
      colorDirect: "#38bdf8",
      colorCobalt: "transparent",
      description: "No characteristic flame coloration (dull pale bluish-grey flicker only).",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "Yellowish brown / Yellow",
      residueCold: "Yellow",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Melts into a liquid and decomposes with evolution of an inflammable burning odour and faint vinegar fumes, leaving a yellow residue that fuses into the glass.",
    },
    solubilityInWater: "very_soluble",
    solubilityInDilHcl: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.08)",
  },
];

/**
 * Salt selection frequency weights.
 * Ammonium-based compounds are kept low-frequency (~4.8% combined chance)
 * to prioritize the more complex, lengthier qualitative procedures:
 * Lead (Pb²⁺), Strontium (Sr²⁺), Barium (Ba²⁺), Nitrate (NO₃⁻), Acetate (CH₃COO⁻), etc.
 */
export const SALT_WEIGHTS: Record<string, number> = {
  // Ammonium compounds (low frequency)
  NH4Cl: 1,
  NH4Br: 1,
  NH42CO3: 1,

  // Intermediate salts
  ZnSO4: 4,
  MgSO4: 4,
  MgCO3: 4,

  // Complex multivalent & flame salts
  CaCO3: 6,
  BaCl2: 6,
  SrCl2: 6,
  Al2SO43: 6,

  // Highly rich, lengthier analytical compounds (Pb, Sr, Ba with complex radicals)
  SrCO3: 8,
  BaNO32: 8,
  PbCH3COO2: 8,
};

// Precomputed weighted lookup array
export const WEIGHTED_SALT_IDS: string[] = (() => {
  const list: string[] = [];
  for (const salt of SALT_DATABASE) {
    const weight = SALT_WEIGHTS[salt.id] ?? 3;
    for (let i = 0; i < weight; i++) {
      list.push(salt.id);
    }
  }
  return list;
})();

/**
 * Deterministically select an unknown salt from a session seed.
 * User requirement: Guaranteed to return the Lead compound Pb(CH3COO)2 every 2 salts
 * (i.e. every alternate salt session: seeds where s % 2 === 0).
 * On the other alternate rolls (s % 2 === 1), it samples from the remaining salts
 * (Sr, Ba, Al, Ca, Zn, Mg, etc.).
 */
export function getUnknownSaltFromSeed(seed: number): SaltDefinition {
  const s = Math.abs(seed);

  // Every 2 salts: guaranteed Lead Acetate Pb(CH3COO)2
  if (s % 2 === 0) {
    const leadSalt = SALT_DATABASE.find((salt) => salt.id === "PbCH3COO2");
    if (leadSalt) return leadSalt;
  }

  // On other alternate rolls, select from the non-lead salts
  const nonLeadSalts = WEIGHTED_SALT_IDS.filter((id) => id !== "PbCH3COO2");
  const hash = Math.imul(s, 2654435761);
  const positiveHash = Math.abs(hash ^ (hash >>> 16));
  const selectedId = nonLeadSalts[positiveHash % nonLeadSalts.length];
  return SALT_DATABASE.find((salt) => salt.id === selectedId) || SALT_DATABASE[0];
}

export type SaltReagentId =
  | "distilled_water"
  | "dil_hcl"
  | "dil_h2so4"
  | "conc_h2so4"
  | "dil_ch3cooh"
  | "naoh"
  | "nh4cl_solid"
  | "nh4oh"
  | "h2s_water"
  | "amm_carbonate"
  | "na2hpo4"
  | "k2cro4"
  | "amm_sulphate"
  | "amm_oxalate"
  | "bacl2"
  | "agno3"
  | "cu_turnings"
  | "feso4_brownring"
  | "lead_acetate"
  | "k4fe_cn6"
  | "litmus_lake"
  | "nessler"
  | "chromyl_reagents"
  | "cl2_water_ccl4"
  | "ki"
  | "neutral_fecl3"
  | "ethanol";

export interface ReagentInfo {
  id: SaltReagentId;
  name: string;
  formula: string;
  category: "Solvents & Acids" | "Group Reagents" | "Confirmatory";
  color: string;
}

export const SALT_REAGENTS: ReagentInfo[] = [
  // Solvents & Acids
  { id: "distilled_water", name: "Distilled Water", formula: "H₂O", category: "Solvents & Acids", color: "#e0f2fe" },
  { id: "dil_hcl", name: "Dilute HCl", formula: "dil. HCl", category: "Solvents & Acids", color: "#f8fafc" },
  { id: "dil_h2so4", name: "Dilute H₂SO₄", formula: "dil. H₂SO₄", category: "Solvents & Acids", color: "#f8fafc" },
  { id: "conc_h2so4", name: "Conc. H₂SO₄", formula: "conc. H₂SO₄", category: "Solvents & Acids", color: "#fef08a" },
  { id: "dil_ch3cooh", name: "Dilute Acetic Acid", formula: "CH₃COOH", category: "Solvents & Acids", color: "#f8fafc" },

  // Group Reagents & Bases
  { id: "naoh", name: "Sodium Hydroxide", formula: "NaOH (aq)", category: "Group Reagents", color: "#f8fafc" },
  { id: "nh4cl_solid", name: "Solid Ammonium Chloride", formula: "NH₄Cl (solid)", category: "Group Reagents", color: "#f8fafc" },
  { id: "nh4oh", name: "Ammonium Hydroxide", formula: "NH₄OH (aq)", category: "Group Reagents", color: "#f8fafc" },
  { id: "h2s_water", name: "Hydrogen Sulphide Water", formula: "H₂S (aq)", category: "Group Reagents", color: "#f1f5f9" },
  { id: "amm_carbonate", name: "Ammonium Carbonate", formula: "(NH₄)₂CO₃ (aq)", category: "Group Reagents", color: "#f8fafc" },
  { id: "na2hpo4", name: "Disodium Hydrogen Phosphate", formula: "Na₂HPO₄ (aq)", category: "Group Reagents", color: "#f8fafc" },

  // Confirmatory Reagents
  { id: "ki", name: "Potassium Iodide Solution", formula: "KI (aq)", category: "Confirmatory", color: "#fef08a" },
  { id: "neutral_fecl3", name: "Neutral Ferric Chloride", formula: "Neutral FeCl₃", category: "Confirmatory", color: "#d97706" },
  { id: "ethanol", name: "Absolute Ethanol", formula: "C₂H₅OH", category: "Confirmatory", color: "#f8fafc" },
  { id: "k2cro4", name: "Potassium Chromate", formula: "K₂CrO₄ (aq)", category: "Confirmatory", color: "#fde047" },
  { id: "amm_sulphate", name: "Ammonium Sulphate", formula: "(NH₄)₂SO₄ (aq)", category: "Confirmatory", color: "#f8fafc" },
  { id: "amm_oxalate", name: "Ammonium Oxalate", formula: "(NH₄)₂C₂O₄ (aq)", category: "Confirmatory", color: "#f8fafc" },
  { id: "k4fe_cn6", name: "Potassium Ferrocyanide", formula: "K₄[Fe(CN)₆] (aq)", category: "Confirmatory", color: "#fef08a" },
  { id: "litmus_lake", name: "Blue Litmus Solution", formula: "Blue Litmus", category: "Confirmatory", color: "#3b82f6" },
  { id: "nessler", name: "Nessler's Reagent", formula: "K₂[HgI₄] (aq)", category: "Confirmatory", color: "#fef08a" },
  { id: "bacl2", name: "Barium Chloride", formula: "BaCl₂ (aq)", category: "Confirmatory", color: "#f8fafc" },
  { id: "agno3", name: "Silver Nitrate", formula: "AgNO₃ (aq)", category: "Confirmatory", color: "#e2e8f0" },
  { id: "cu_turnings", name: "Copper Turnings", formula: "Cu turnings", category: "Confirmatory", color: "#b45309" },
  { id: "feso4_brownring", name: "Fresh FeSO₄ Solution", formula: "FeSO₄ (aq)", category: "Confirmatory", color: "#bbf7d0" },
  { id: "lead_acetate", name: "Lead Acetate Solution", formula: "(CH₃COO)₂Pb (aq)", category: "Confirmatory", color: "#ffffff" },
  { id: "chromyl_reagents", name: "Chromyl Chloride Pack", formula: "Solid K₂Cr₂O₇ + conc. H₂SO₄", category: "Confirmatory", color: "#ea580c" },
  { id: "cl2_water_ccl4", name: "Chlorine Water + CCl₄", formula: "Cl₂ (aq) + CCl₄", category: "Confirmatory", color: "#f59e0b" },
];

export interface WetReactionResult {
  liquidColor: string;
  liquidOpacity: number;
  precipitateColor?: string;
  precipitateType?: "curdy" | "gelatinous" | "heavy" | "crystalline" | "flocculent" | "fine" | "dense" | "powder" | "milky";
  hasEffervescence: boolean;
  bubbleRate?: number;
  hasBrownRing?: boolean;
  hasVapor?: boolean;
  sensoryDescription: string;
  dissolvesInExcess?: boolean;
  triggeredReactions?: { reactionId: SaltReactionId; context?: SaltReactionContext }[];
}

export interface ReactionOptions {
  solvent?: "none" | "water" | "dil_hcl";
  isScratched?: boolean;
  allReagents?: Partial<Record<SaltReagentId, number>>;
  limeWaterStage?: number;
  hasCooled?: boolean;
}

export function calculateSaltReaction(
  salt: SaltDefinition,
  reagentId: SaltReagentId,
  dropCount: number = 1,
  hasWater: boolean = false,
  hasHeated: boolean = false,
  options?: ReactionOptions
): WetReactionResult {
  const { cation, anion } = salt;
  const solvent = options?.solvent || (hasWater ? "water" : "none");
  const isScratched = options?.isScratched ?? false;
  const hasCooled = options?.hasCooled ?? false;
  const allReagents: Partial<Record<SaltReagentId, number>> = options?.allReagents || {};

  // 1. DISTILLED WATER (SOLVENT ADDITION)
  if (reagentId === "distilled_water") {
    if (salt.solubilityInWater === "insoluble") {
      return {
        liquidColor: "rgba(255, 255, 255, 0.2)",
        liquidOpacity: 0.35,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "White solid remains completely undissolved at the bottom of the tube; liquid remains cloudy and turbid with suspended particles even upon vigorous shaking. (Insoluble in cold and hot water).",
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "White crystalline solid dissolves completely upon swirling, yielding a crystal-clear, colourless solution (Original Solution prepared in water).",
    };
  }

  // 2. DILUTE HYDROCHLORIC ACID (dil_hcl)
  if (reagentId === "dil_hcl") {
    if (solvent === "none" || solvent === "dil_hcl") {
      // Carbonates dissolve in dil HCl with brisk effervescence
      if (anion === "CO3_2-") {
        return {
          liquidColor: "rgba(255, 255, 255, 0.08)",
          liquidOpacity: 0.2,
          hasEffervescence: true,
          bubbleRate: 8,
          sensoryDescription:
            "Brisk effervescence of a colourless, odourless gas. The solid dissolves completely, producing a crystal-clear, colourless solution.",
          triggeredReactions: [
            { reactionId: "carbonate_acid_evolution", context: { reagentUsed: "dil_hcl" } },
          ],
        };
      }
      if (cation === "Pb2+") {
        return {
          liquidColor: "#ffffff",
          liquidOpacity: 0.45,
          precipitateColor: "#ffffff",
          precipitateType: "heavy",
          hasEffervescence: false,
          hasVapor: true,
          sensoryDescription:
            "White crystalline solid reacts with dilute HCl forming a dense white precipitate accompanied by a faint penetrating smell of vinegar and faint wisps of vapour.",
          triggeredReactions: [{ reactionId: "lead_chloride_precipitation" }],
        };
      }
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "Solid dissolves completely in dilute HCl without gas evolution, producing a clear, colourless solution.",
      };
    }

    // When added to an already prepared solution as Group I Reagent:
    if (cation === "Pb2+") {
      if (hasCooled && hasHeated) {
        return {
          liquidColor: "rgba(255, 255, 255, 0.08)",
          liquidOpacity: 0.2,
          precipitateColor: "#ffffff",
          precipitateType: "crystalline",
          hasEffervescence: false,
          sensoryDescription:
            "On cooling the boiled solution under cold water, glistening needle-like white crystals separate out from the clear solution and deposit at the bottom.",
        };
      }
      if (hasHeated) {
        return {
          liquidColor: "rgba(255, 255, 255, 0.08)",
          liquidOpacity: 0.2,
          hasEffervescence: false,
          sensoryDescription:
            "The white precipitate dissolves completely upon boiling to yield a crystal-clear, colourless liquid.",
        };
      }
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.45,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "Immediate formation of a heavy, chalky white precipitate upon adding dilute HCl.",
        triggeredReactions: [{ reactionId: "lead_chloride_precipitation" }],
      };
    }

    if (cation === "Zn2+" && (allReagents["h2s_water"] ?? 0) > 0) {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        bubbleRate: 4,
        hasVapor: true,
        sensoryDescription:
          "The greyish-white precipitate dissolves in dilute HCl with evolution of a gas having a rotten-egg smell.",
        triggeredReactions: [{ reactionId: "zinc_sulphide_acid_dissolution" }],
      };
    }

    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed with dilute HCl.",
    };
  }

  // 3. DILUTE SULPHURIC ACID (dil_h2so4)
  if (reagentId === "dil_h2so4") {
    if (anion === "CO3_2-") {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        bubbleRate: 9,
        sensoryDescription:
          "Rapid, vigorous effervescence of a colourless, odourless gas which turns lime water milky. Test tube feels slightly cool to touch.",
        triggeredReactions: [
          { reactionId: "carbonate_acid_evolution", context: { reagentUsed: "dil_h2so4" } },
        ],
      };
    }
    if (anion === "CH3COO-") {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        hasVapor: true,
        sensoryDescription:
          "A distinct, penetrating vinegar-like smell evolves in the cold without heating, accompanied by faint wisps of vapour.",
        triggeredReactions: [
          { reactionId: "acetate_dilute_acid", context: { reagentUsed: "dil_h2so4" } },
        ],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "No effervescence or gas evolution observed with dilute sulphuric acid in cold or on gentle warming.",
    };
  }

  // 4. CONCENTRATED SULPHURIC ACID (conc_h2so4)
  if (reagentId === "conc_h2so4") {
    if (anion === "CH3COO-") {
      if ((allReagents["ethanol"] ?? 0) > 0) {
        if (hasHeated) {
          return {
            liquidColor: "rgba(255, 255, 255, 0.15)",
            liquidOpacity: 0.25,
            hasEffervescence: false,
            hasVapor: true,
            sensoryDescription:
              "On gentle warming with ethanol and concentrated H₂SO₄, a pleasant, sweet fruity fragrance (reminiscent of fruit drops) is distinctly perceived.",
            triggeredReactions: [{ reactionId: "acetate_esterification" }],
          };
        }
        return {
          liquidColor: "rgba(255, 255, 255, 0.1)",
          liquidOpacity: 0.2,
          hasEffervescence: false,
          hasVapor: true,
          sensoryDescription:
            "Concentrated H₂SO₄ added to the ethanol mixture; gentle warming over the flame is required to release the sweet fruity ester odour.",
        };
      }
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        hasVapor: true,
        sensoryDescription:
          "A sharp, penetrating vinegar-like odour evolves with faint misty vapours, intensifying distinctly upon warming.",
        triggeredReactions: [
          { reactionId: "acetate_dilute_acid", context: { reagentUsed: "conc_h2so4" } },
        ],
      };
    }
    if (anion === "Cl-") {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        bubbleRate: 5,
        sensoryDescription:
          "Colourless gas with a pungent, suffocating odor evolves with effervescence. Dense white fumes form when a glass rod moistened with NH₄OH is held near the mouth of the tube.",
        triggeredReactions: [{ reactionId: "chloride_acid_evolution" }],
      };
    }
    if (anion === "Br-") {
      return {
        liquidColor: "rgba(180, 83, 9, 0.35)",
        liquidOpacity: 0.4,
        hasEffervescence: true,
        bubbleRate: 6,
        sensoryDescription:
          "Copious reddish-brown pungent gas with choking odor evolves with effervescence (evolves readily in the cold, and intensifies vigorously upon heating).",
        triggeredReactions: [
          { reactionId: "bromide_acid_evolution" },
          { reactionId: "bromide_conc_h2so4_oxidation" },
        ],
      };
    }
    if (anion === "NO3-") {
      if ((allReagents["feso4_brownring"] ?? 0) > 0) {
        return {
          liquidColor: "#bbf7d0",
          liquidOpacity: 0.3,
          hasBrownRing: true,
          hasEffervescence: false,
          sensoryDescription:
            "A sharp, distinct dark brown ring forms at the liquid-liquid junction between the two layers.",
          triggeredReactions: [
            { reactionId: "nitrate_brown_ring_reduction" },
            { reactionId: "nitrate_brown_ring_complex" },
          ],
        };
      }
      if ((allReagents["cu_turnings"] ?? 0) > 0 || hasHeated) {
        return {
          liquidColor: "#0284c7",
          liquidOpacity: 0.7,
          hasEffervescence: true,
          bubbleRate: 8,
          sensoryDescription:
            "Dense reddish-brown fumes evolve vigorously, while the liquid in the tube turns a vibrant bright bluish-green.",
          triggeredReactions:
            (allReagents["cu_turnings"] ?? 0) > 0
              ? [{ reactionId: "nitrate_copper_turnings" }]
              : undefined,
        };
      }
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "No reaction or gas evolution with concentrated H₂SO₄ alone in cold or on gentle warming.",
      };
    }
    if (anion === "CO3_2-") {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        bubbleRate: 7,
        sensoryDescription: "Brisk effervescence of a colourless, odourless gas.",
        triggeredReactions: [
          { reactionId: "carbonate_acid_evolution", context: { reagentUsed: "conc_h2so4" } },
        ],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "No pungent, colored, or acidic fumes evolved on heating with concentrated H₂SO₄.",
    };
  }

  // 5. SODIUM HYDROXIDE (naoh)
  if (reagentId === "naoh") {
    // Group 0 Test (NaOH + Heat on solid/solution)
    if (hasHeated) {
      if (cation === "NH4+") {
        return {
          liquidColor: "rgba(255, 255, 255, 0.08)",
          liquidOpacity: 0.2,
          hasEffervescence: true,
          bubbleRate: 5,
          sensoryDescription:
            "A colourless gas with a sharp, pungent choking ammoniacal smell evolves vigorously on heating. A glass rod dipped in conc. HCl held at the tube mouth produces dense white fumes. Moist red litmus paper held over the tube turns blue.",
          triggeredReactions: [{ reactionId: "ammonium_naoh_evolution" }],
        };
      }
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "No pungent gas evolved upon heating with NaOH; glass rod dipped in conc. HCl produces no white fumes; red litmus paper shows no color change.",
      };
    }

    // Group III Confirmatory: Al³⁺ ppt + excess NaOH
    if (cation === "Al3+") {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "The white gelatinous precipitate dissolves completely upon adding excess NaOH, yielding a crystal-clear, colourless solution.",
        triggeredReactions:
          (allReagents["nh4oh"] ?? 0) > 0
            ? [{ reactionId: "aluminium_hydroxide_naoh_dissolution" }]
            : undefined,
      };
    }

    // Group IV Confirmatory: Zn²⁺ ppt + NaOH
    if (cation === "Zn2+") {
      if (dropCount <= 2) {
        return {
          liquidColor: "#ffffff",
          liquidOpacity: 0.3,
          precipitateColor: "#ffffff",
          precipitateType: "flocculent",
          hasEffervescence: false,
          sensoryDescription: "A white precipitate forms upon initial addition of NaOH.",
          triggeredReactions: [{ reactionId: "zinc_hydroxide_precipitation" }],
        };
      }
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "The white precipitate dissolves completely in excess NaOH to form a clear, colourless solution.",
        triggeredReactions: [{ reactionId: "zinc_hydroxide_naoh_dissolution" }],
      };
    }

    // Pb²⁺ + NaOH: forms white ppt soluble in excess NaOH (or dissolves PbCrO4)
    if (cation === "Pb2+") {
      if ((allReagents["k2cro4"] ?? 0) > 0) {
        return {
          liquidColor: "rgba(250, 204, 21, 0.4)",
          liquidOpacity: 0.4,
          hasEffervescence: false,
          sensoryDescription:
            "The yellow precipitate dissolves completely in excess sodium hydroxide solution to yield a clear yellow liquid.",
          triggeredReactions: [{ reactionId: "lead_chromate_naoh_dissolution" }],
        };
      }
      if (dropCount <= 2) {
        return {
          liquidColor: "#ffffff",
          liquidOpacity: 0.4,
          precipitateColor: "#ffffff",
          precipitateType: "heavy",
          hasEffervescence: false,
          sensoryDescription: "A chalky white precipitate forms upon initial addition of NaOH.",
          triggeredReactions: [{ reactionId: "lead_naoh_precipitation" }],
        };
      }
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "The white precipitate dissolves completely upon adding excess NaOH to form a clear, colourless solution.",
        triggeredReactions: [{ reactionId: "lead_naoh_excess_dissolution" }],
      };
    }

    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No visible precipitation observed.",
    };
  }

  // 6. NESSLER'S REAGENT (nessler)
  if (reagentId === "nessler") {
    if (cation === "NH4+") {
      return {
        liquidColor: "#78350f",
        liquidOpacity: 0.85,
        precipitateColor: "#78350f",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "Immediate formation of a heavy, dense chocolate reddish-brown precipitate.",
        triggeredReactions: [{ reactionId: "ammonium_nessler" }],
      };
    }
    return {
      liquidColor: "rgba(254, 240, 138, 0.3)",
      liquidOpacity: 0.3,
      hasEffervescence: false,
      sensoryDescription:
        "No reddish-brown precipitate formed; solution remains clear pale yellowish.",
    };
  }

  // 7. SOLID AMMONIUM CHLORIDE (nh4cl_solid)
  if (reagentId === "nh4cl_solid") {
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "Solid NH₄Cl added and swirled to dissolve completely.",
    };
  }

  // 8. AMMONIUM HYDROXIDE (nh4oh) - Group III Reagent & AgCl dissolution
  if (reagentId === "nh4oh") {
    if ((allReagents["agno3"] ?? 0) > 0 && anion === "Cl-") {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "The curdy white precipitate dissolves completely in excess NH₄OH to yield a crystal-clear, colourless solution.",
        triggeredReactions: [{ reactionId: "chloride_silver_ammonia_dissolution" }],
      };
    }
    if ((allReagents["agno3"] ?? 0) > 0 && anion === "Br-") {
      return {
        liquidColor: "#fef08a",
        liquidOpacity: 0.3,
        precipitateColor: "#fef08a",
        precipitateType: "curdy",
        hasEffervescence: false,
        sensoryDescription:
          "The pale yellow precipitate is only sparingly soluble in excess NH₄OH.",
      };
    }
    if (cation === "Pb2+") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.4,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "A chalky white precipitate forms, which remains insoluble upon adding excess NH₄OH.",
      };
    }
    if (cation === "Al3+") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.3,
        precipitateColor: "#ffffff",
        precipitateType: "gelatinous",
        hasEffervescence: false,
        sensoryDescription:
          "A voluminous, translucent white gelatinous precipitate forms.",
        triggeredReactions: [{ reactionId: "aluminium_hydroxide_precipitation" }],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "No precipitate formed with NH₄Cl and excess NH₄OH.",
    };
  }

  // 9. HYDROGEN SULPHIDE WATER (h2s_water) - Group II / Group IV
  if (reagentId === "h2s_water") {
    if (cation === "Pb2+") {
      return {
        liquidColor: "#18181b",
        liquidOpacity: 0.85,
        precipitateColor: "#09090b",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "Immediate formation of a dense, heavy black precipitate upon passing H₂S gas.",
        triggeredReactions: [
          {
            reactionId: "lead_sulphide_precipitation",
            context: { inPbCl2Context: (allReagents["dil_hcl"] ?? 0) > 0 },
          },
        ],
      };
    }

    // In ammoniacal medium (NH4Cl + NH4OH present) -> Group IV
    if ((allReagents["nh4oh"] ?? 0) > 0 || (allReagents["nh4cl_solid"] ?? 0) > 0) {
      if (cation === "Zn2+") {
        return {
          liquidColor: "#f1f5f9",
          liquidOpacity: 0.35,
          precipitateColor: "#f1f5f9",
          precipitateType: "flocculent",
          hasEffervescence: false,
          sensoryDescription:
            "A dull white / greyish-white precipitate forms.",
          triggeredReactions: [{ reactionId: "zinc_sulphide_precipitation" }],
        };
      }
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "No precipitate formed on passing H₂S in ammoniacal medium.",
      };
    }

    // In acidic medium -> Group II
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "No precipitate formed on passing H₂S in acidic medium.",
    };
  }

  // 10. AMMONIUM CARBONATE (amm_carbonate) - Group V Reagent
  if (reagentId === "amm_carbonate") {
    if (cation === "Ba2+" || cation === "Sr2+" || cation === "Ca2+") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.45,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "A dense, heavy white precipitate forms.",
        triggeredReactions: [{ reactionId: "group5_carbonate_precipitation" }],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "No precipitate formed with ammonium carbonate in ammoniacal buffer.",
    };
  }

  // 11. DISODIUM HYDROGEN PHOSPHATE (na2hpo4) - Group VI Reagent
  if (reagentId === "na2hpo4") {
    if (cation === "Mg2+") {
      if (isScratched) {
        return {
          liquidColor: "#ffffff",
          liquidOpacity: 0.35,
          precipitateColor: "#ffffff",
          precipitateType: "crystalline",
          hasEffervescence: false,
          sensoryDescription:
            "A fine white crystalline precipitate forms, adhering distinctly along the scratched inner walls of the test tube.",
          triggeredReactions: [{ reactionId: "magnesium_ammonium_phosphate" }],
        };
      }
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "Solution remains clear; scratching the inner glass walls with a glass rod is needed to induce crystallization.",
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "No precipitate formed with disodium hydrogen phosphate even after scratching.",
    };
  }

  // 12. POTASSIUM CHROMATE (k2cro4) - Group V / Pb²⁺ Confirmatory
  if (reagentId === "k2cro4") {
    if (cation === "Pb2+") {
      if ((allReagents["naoh"] ?? 0) > 0) {
        return {
          liquidColor: "rgba(250, 204, 21, 0.4)",
          liquidOpacity: 0.4,
          hasEffervescence: false,
          sensoryDescription:
            "The yellow precipitate dissolves completely in excess sodium hydroxide solution to yield a clear yellow liquid.",
          triggeredReactions: [{ reactionId: "lead_chromate_naoh_dissolution" }],
        };
      }
      return {
        liquidColor: "#facc15",
        liquidOpacity: 0.85,
        precipitateColor: "#facc15",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "Immediate formation of a bright canary-yellow precipitate. The precipitate is insoluble in dilute acetic acid.",
        triggeredReactions: [
          {
            reactionId: "lead_chromate_precipitation",
            context: { inPbCl2Context: (allReagents["dil_hcl"] ?? 0) > 0 },
          },
        ],
      };
    }
    if (cation === "Ba2+") {
      return {
        liquidColor: "#facc15",
        liquidOpacity: 0.8,
        precipitateColor: "#facc15",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "Immediate formation of a bright canary-yellow precipitate.",
        triggeredReactions: [
          {
            reactionId: "barium_chromate_precipitation",
            context: { inAcetateMedium: (allReagents["dil_ch3cooh"] ?? 0) > 0 },
          },
        ],
      };
    }
    if (cation === "Sr2+" || cation === "Ca2+") {
      return {
        liquidColor: "rgba(250, 204, 21, 0.4)",
        liquidOpacity: 0.4,
        hasEffervescence: false,
        sensoryDescription:
          "No yellow precipitate formed; solution remains clear orange-yellow.",
      };
    }
    return {
      liquidColor: "rgba(250, 204, 21, 0.3)",
      liquidOpacity: 0.3,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed.",
    };
  }

  // 13. AMMONIUM SULPHATE (amm_sulphate) - Group V Confirmatory
  if (reagentId === "amm_sulphate") {
    if (cation === "Sr2+") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.35,
        precipitateColor: "#ffffff",
        precipitateType: "crystalline",
        hasEffervescence: false,
        sensoryDescription:
          "A white precipitate forms upon boiling and scratching the inner walls of the tube with a glass rod.",
        triggeredReactions: [
          {
            reactionId: "strontium_sulphate_precipitation",
            context: { inAcetateMedium: (allReagents["dil_ch3cooh"] ?? 0) > 0 },
          },
        ],
      };
    }
    if (cation === "Ca2+") {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "No white precipitate formed even after boiling and scratching the inner tube walls.",
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed.",
    };
  }

  // 14. AMMONIUM OXALATE (amm_oxalate) - Group V Confirmatory
  if (reagentId === "amm_oxalate") {
    if (cation === "Ca2+") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.45,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "Immediate formation of a dense, heavy white precipitate.",
        triggeredReactions: [
          {
            reactionId: "calcium_oxalate_precipitation",
            context: { inAcetateMedium: (allReagents["dil_ch3cooh"] ?? 0) > 0 },
          },
        ],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed.",
    };
  }

  // 15. POTASSIUM FERROCYANIDE (k4fe_cn6) - Group IV Confirmatory
  if (reagentId === "k4fe_cn6") {
    if (cation === "Zn2+") {
      return {
        liquidColor: "#e2e8f0",
        liquidOpacity: 0.45,
        precipitateColor: "#e2e8f0",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "A distinct bluish-white (greyish-white) precipitate forms.",
        triggeredReactions: [{ reactionId: "zinc_ferrocyanide_precipitation" }],
      };
    }
    return {
      liquidColor: "rgba(254, 240, 138, 0.2)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No bluish-white precipitate formed.",
    };
  }

  // 16. BLUE LITMUS LAKE TEST (litmus_lake) - Group III Confirmatory
  if (reagentId === "litmus_lake") {
    if (cation === "Al3+") {
      return {
        liquidColor: "rgba(59, 130, 246, 0.25)",
        liquidOpacity: 0.4,
        precipitateColor: "#1d4ed8",
        precipitateType: "gelatinous",
        hasEffervescence: false,
        sensoryDescription:
          "A distinct blue floating gelatinous mass (blue lake) forms in the colourless supernatant liquid.",
      };
    }
    return {
      liquidColor: "rgba(59, 130, 246, 0.2)",
      liquidOpacity: 0.3,
      hasEffervescence: false,
      sensoryDescription: "No blue lake formation observed.",
    };
  }

  // 17. SILVER NITRATE (agno3) - Cl⁻ / Br⁻
  if (reagentId === "agno3") {
    if (anion === "Cl-") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.4,
        precipitateColor: "#ffffff",
        precipitateType: "curdy",
        hasEffervescence: false,
        sensoryDescription:
          "A curdy white precipitate forms immediately, which dissolves completely in excess NH₄OH to yield a clear solution.",
        triggeredReactions: [{ reactionId: "chloride_silver_precipitation" }],
      };
    }
    if (anion === "Br-") {
      return {
        liquidColor: "#fef08a",
        liquidOpacity: 0.4,
        precipitateColor: "#fef08a",
        precipitateType: "curdy",
        hasEffervescence: false,
        sensoryDescription:
          "A pale yellow precipitate forms, which is sparingly soluble in excess NH₄OH.",
        triggeredReactions: [{ reactionId: "bromide_silver_precipitation" }],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed with AgNO₃.",
    };
  }

  // 18. CHROMYL CHLORIDE PACK (chromyl_reagents) - Confirmatory for Cl⁻
  if (reagentId === "chromyl_reagents") {
    if (anion === "Cl-") {
      return {
        liquidColor: "#ea580c",
        liquidOpacity: 0.7,
        hasEffervescence: true,
        bubbleRate: 6,
        sensoryDescription:
          "Reddish-orange vapours evolve upon heating. Passing the gas into NaOH turns the solution bright yellow. On acidifying with dilute acetic acid and adding lead acetate, a bright canary-yellow precipitate forms.",
        triggeredReactions: [
          { reactionId: "chromyl_chloride_evolution" },
          { reactionId: "chromyl_chloride_naoh_absorption" },
          { reactionId: "chromyl_chloride_lead_precipitate" },
        ],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "No reddish-orange vapours evolved upon heating with solid K₂Cr₂O₇ and conc. H₂SO₄.",
    };
  }

  // 19. CHLORINE WATER + CCl₄ (cl2_water_ccl4) - Confirmatory for Br⁻
  if (reagentId === "cl2_water_ccl4") {
    if (anion === "Br-") {
      return {
        liquidColor: "rgba(217, 119, 6, 0.6)",
        liquidOpacity: 0.75,
        hasEffervescence: false,
        sensoryDescription:
          "On shaking vigorously with chlorine water and CCl₄, the lower organic layer separates into an intense, glowing orange-brown globule.",
        triggeredReactions: [{ reactionId: "bromide_chlorine_water" }],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "Organic layer remains colourless.",
    };
  }

  // 20. FRESH FeSO₄ SOLUTION (feso4_brownring) - Brown Ring Test for NO3⁻
  if (reagentId === "feso4_brownring") {
    if (anion === "NO3-") {
      return {
        liquidColor: "#bbf7d0",
        liquidOpacity: 0.3,
        hasBrownRing: true,
        hasEffervescence: false,
        sensoryDescription:
          "A sharp, distinct dark brown ring forms at the liquid-liquid junction between the two layers.",
        triggeredReactions: [
          { reactionId: "nitrate_brown_ring_reduction" },
          { reactionId: "nitrate_brown_ring_complex" },
        ],
      };
    }
    return {
      liquidColor: "#bbf7d0",
      liquidOpacity: 0.25,
      hasEffervescence: false,
      sensoryDescription: "No brown ring formed at the liquid junction.",
    };
  }

  // 21. BARIUM CHLORIDE (bacl2) - Confirmatory for SO4²⁻
  if (reagentId === "bacl2") {
    if (anion === "SO4_2-") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.5,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "A dense, heavy white precipitate forms immediately. The precipitate is completely insoluble in excess dilute HCl and on boiling.",
        triggeredReactions: [{ reactionId: "sulphate_barium_precipitation" }],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No white precipitate formed with BaCl₂.",
    };
  }

  // 22. LEAD ACETATE SOLUTION (lead_acetate) - Confirmatory for SO4²⁻
  if (reagentId === "lead_acetate") {
    if (anion === "SO4_2-") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.45,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "A dense white precipitate forms with lead acetate in dilute acetic acid, soluble in hot ammonium acetate.",
        triggeredReactions: [{ reactionId: "sulphate_lead_precipitation" }],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No white precipitate formed.",
    };
  }

  // 23. COPPER TURNINGS (cu_turnings)
  if (reagentId === "cu_turnings") {
    if (anion === "NO3-" && ((allReagents["conc_h2so4"] ?? 0) > 0 || hasHeated)) {
      return {
        liquidColor: "#0284c7",
        liquidOpacity: 0.7,
        hasEffervescence: true,
        bubbleRate: 8,
        sensoryDescription:
          "Dense reddish-brown fumes evolve vigorously on heating, and the liquid turns a bright bluish-green.",
        triggeredReactions: [{ reactionId: "nitrate_copper_turnings" }],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "Copper turnings added to the tube.",
    };
  }

  // 24. DILUTE ACETIC ACID (dil_ch3cooh)
  if (reagentId === "dil_ch3cooh") {
    if ((cation === "Ba2+" || cation === "Sr2+" || cation === "Ca2+") && (allReagents["amm_carbonate"] ?? 0) > 0) {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        bubbleRate: 4,
        sensoryDescription:
          "The white carbonate precipitate dissolves completely in dilute acetic acid with mild effervescence, yielding a clear solution.",
        triggeredReactions: [{ reactionId: "group5_carbonate_acetic_dissolution" }],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "Dilute acetic acid added to acidify the solution.",
    };
  }

  // 25. POTASSIUM IODIDE (ki) - Confirmatory for Pb²⁺
  if (reagentId === "ki") {
    if (cation === "Pb2+") {
      if (hasCooled && hasHeated) {
        return {
          liquidColor: "rgba(254, 240, 138, 0.3)",
          liquidOpacity: 0.4,
          precipitateColor: "#f59e0b",
          precipitateType: "crystalline",
          hasEffervescence: false,
          sensoryDescription:
            "On cooling the boiled solution under cold tap water, glistening golden spangles separate out, swirling and shimmering through the liquid (golden rain effect).",
        };
      }
      if (hasHeated) {
        return {
          liquidColor: "rgba(254, 240, 138, 0.25)",
          liquidOpacity: 0.25,
          hasEffervescence: false,
          sensoryDescription:
            "Upon boiling, the yellow precipitate dissolves completely, yielding a crystal-clear, colourless liquid.",
        };
      }
      return {
        liquidColor: "#facc15",
        liquidOpacity: 0.85,
        precipitateColor: "#eab308",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "Immediate formation of a brilliant canary-yellow precipitate.",
        triggeredReactions: [
          {
            reactionId: "lead_iodide_precipitation",
            context: { inPbCl2Context: (allReagents["dil_hcl"] ?? 0) > 0 },
          },
        ],
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "No precipitate formed with potassium iodide solution; liquid remains clear.",
    };
  }

  // 26. NEUTRAL FERRIC CHLORIDE (neutral_fecl3) - Confirmatory for CH3COO⁻
  if (reagentId === "neutral_fecl3") {
    if (anion === "CH3COO-") {
      if (hasHeated) {
        return {
          liquidColor: "#7f1d1d",
          liquidOpacity: 0.75,
          precipitateColor: "#7c2d12",
          precipitateType: "heavy",
          hasEffervescence: false,
          sensoryDescription:
            "On boiling the blood-red solution with water, a reddish-brown precipitate forms, leaving a nearly colourless supernatant.",
          triggeredReactions: [{ reactionId: "acetate_fecl3_hydrolysis" }],
        };
      }
      return {
        liquidColor: "#991b1b",
        liquidOpacity: 0.85,
        hasEffervescence: false,
        sensoryDescription:
          "An intense, deep blood-red coloration develops immediately upon adding neutral ferric chloride solution.",
        triggeredReactions: [{ reactionId: "acetate_fecl3_complex" }],
      };
    }
    return {
      liquidColor: "rgba(234, 179, 8, 0.35)",
      liquidOpacity: 0.35,
      hasEffervescence: false,
      sensoryDescription:
        "No characteristic color change or precipitate; solution takes on the pale yellow-brown tint of ferric chloride.",
    };
  }

  // 27. ETHANOL (ethanol) - Ester Test for CH3COO⁻
  if (reagentId === "ethanol") {
    if (anion === "CH3COO-") {
      if ((allReagents["conc_h2so4"] ?? 0) > 0) {
        if (hasHeated) {
          return {
            liquidColor: "rgba(255, 255, 255, 0.15)",
            liquidOpacity: 0.25,
            hasEffervescence: false,
            hasVapor: true,
            sensoryDescription:
              "On gentle warming with ethanol and concentrated H₂SO₄, a pleasant, sweet fruity fragrance (reminiscent of fruit drops) is distinctly perceived.",
            triggeredReactions: [{ reactionId: "acetate_esterification" }],
          };
        }
        return {
          liquidColor: "rgba(255, 255, 255, 0.1)",
          liquidOpacity: 0.2,
          hasEffervescence: false,
          hasVapor: true,
          sensoryDescription:
            "Ethanol and concentrated H₂SO₄ added; warming the test tube gently over the flame is required to release the sweet fruity ester odour.",
        };
      }
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "Ethanol added to the tube. Concentrated H₂SO₄ and gentle heat are required to trigger esterification.",
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.08)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription:
        "No characteristic fruity ester odour detected even on warming.",
    };
  }

  // Default fallback
  return {
    liquidColor: "rgba(255, 255, 255, 0.08)",
    liquidOpacity: 0.2,
    hasEffervescence: false,
    sensoryDescription: "No visible chemical reaction observed.",
  };
}

// ============================================================================
// SECTION 2: REDOX TITRATION DATA & DYNAMICS
// ============================================================================

export type AnalyteType = "mohrs_salt" | "oxalic_acid";

export interface TitrationSession {
  analyte: AnalyteType;
  analyteVolume: number; // typically 20.0 mL
  trueEndpointVolume: number; // e.g. 18.6 mL (hidden from student)
  pipetteUsed: boolean;
  acidAdded: boolean;
  heatedTemp: number; // in deg C, important for oxalic acid (needs 60-70 C)
  currentBuretteVolume: number; // titrant dispensed in mL (0.0 to 50.0)
  isBuretteRefilled: boolean;
  swirlLevel: number; // 0 to 1
  lastActionTime: number;
}

export function generateTitrationSession(seed: number): TitrationSession {
  const isOxalic = (seed % 2) === 1;
  const endpointBase = 16.0 + ((seed * 73) % 80) / 10;
  const roundedEndpoint = Math.round(endpointBase * 10) / 10;

  return {
    analyte: isOxalic ? "oxalic_acid" : "mohrs_salt",
    analyteVolume: 20.0,
    trueEndpointVolume: roundedEndpoint,
    pipetteUsed: false,
    acidAdded: false,
    heatedTemp: 25,
    currentBuretteVolume: 0.0,
    isBuretteRefilled: true,
    swirlLevel: 0,
    lastActionTime: Date.now(),
  };
}

export interface FlaskVisualState {
  liquidColorHex: string;
  transparency: number;
  turbidity: number; // 0 (clear) to 1 (muddy)
  precipitateColor?: string;
  statusDescription: string;
}

export function computeTitrationColor(
  session: TitrationSession,
  dispensedVolume: number,
  isSwirling: boolean
): FlaskVisualState {
  const { analyte, trueEndpointVolume, acidAdded, heatedTemp } = session;

  if (!acidAdded && dispensedVolume > 0.2) {
    return {
      liquidColorHex: "#78350f",
      transparency: 0.7,
      turbidity: 0.8,
      precipitateColor: "#451a03",
      statusDescription:
        "The liquid turns dirty yellowish-brown and deposits a muddy brown precipitate of manganese dioxide (MnO₂), as acidic medium was absent.",
    };
  }

  if (analyte === "oxalic_acid" && heatedTemp < 50 && dispensedVolume > 0.1) {
    return {
      liquidColorHex: "#f43f5e",
      transparency: 0.45,
      turbidity: 0.1,
      statusDescription:
        "The purple drop decolorizes very sluggishly and persists for many seconds because the mixture has not been warmed to 60°C–70°C.",
    };
  }

  const delta = dispensedVolume - trueEndpointVolume;

  if (delta < -0.3) {
    if (isSwirling) {
      return {
        liquidColorHex: "#f8fafc",
        transparency: 0.1,
        turbidity: 0.0,
        statusDescription:
          "Solution is clear and colorless. Deep purple drops of KMnO₄ decolorize immediately upon contact.",
      };
    } else {
      return {
        liquidColorHex: "#f43f5e",
        transparency: 0.18,
        turbidity: 0.0,
        statusDescription:
          "A transient pink swirl is visible in the center where the drop struck, fading on swirling.",
      };
    }
  }

  if (delta >= -0.3 && delta < -0.05) {
    if (isSwirling) {
      return {
        liquidColorHex: "#f8fafc",
        transparency: 0.1,
        turbidity: 0.0,
        statusDescription:
          "Pink color takes 1–2 seconds of continuous swirling to completely decolorize. End-point is very near.",
      };
    } else {
      return {
        liquidColorHex: "#ec4899",
        transparency: 0.28,
        turbidity: 0.0,
        statusDescription:
          "Pink coloration spreads across the flask, taking prolonged swirling to disappear.",
      };
    }
  }

  if (Math.abs(delta) <= 0.05) {
    return {
      liquidColorHex: "#fbcfe8",
      transparency: 0.35,
      turbidity: 0.0,
      statusDescription:
        "A delicate, permanent faint pink coloration persists throughout the entire solution even after vigorous swirling.",
    };
  }

  if (delta > 0.05 && delta <= 0.4) {
    return {
      liquidColorHex: "#f472b6",
      transparency: 0.55,
      turbidity: 0.0,
      statusDescription:
        "Distinct pink coloration persists throughout the solution (slightly past the faint endpoint).",
    };
  }

  return {
    liquidColorHex: "#a21caf",
    transparency: 0.8,
    turbidity: 0.0,
    statusDescription:
      "Deep magenta to dark purple solution — over-titrated with excess unreacted potassium permanganate.",
  };
}

// ============================================================================
// SECTION 3: ORGANIC FUNCTIONAL GROUP DATA & REACTIONS
// ============================================================================

export type FunctionalGroupId =
  | "aldehyde_aliphatic"
  | "aldehyde_aromatic"
  | "ketone_methyl"
  | "ketone_general"
  | "carboxylic_acid_aliphatic"
  | "carboxylic_acid_aromatic"
  | "carboxylic_acid_unsaturated"
  | "alcohol_primary"
  | "alcohol_tertiary"
  | "phenol"
  | "primary_amine";

export interface OrganicCompoundDefinition {
  id: string;
  group: FunctionalGroupId;
  physicalState: "liquid" | "crystalline_solid";
  color: string;
  appearanceDescription: string;
  smellDescription: string;
  isUnsaturated?: boolean;
  isNaohSoluble?: boolean;
}

export const ORGANIC_UNKNOWN_POOL: OrganicCompoundDefinition[] = [
  {
    id: "OG1",
    group: "aldehyde_aliphatic",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Colorless mobile liquid, volatile with vapor mist at room temperature.",
    smellDescription: "Pungent, suffocating, sharply penetrating odor.",
    isUnsaturated: false,
    isNaohSoluble: true,
  },
  {
    id: "OG2",
    group: "aldehyde_aromatic",
    physicalState: "liquid",
    color: "#fef9c3",
    appearanceDescription: "Pale yellowish oily liquid with high refractive index.",
    smellDescription: "Characteristic pleasant bitter almond fragrance.",
    isUnsaturated: false,
    isNaohSoluble: false,
  },
  {
    id: "OG3",
    group: "ketone_methyl",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Clear colorless volatile liquid, miscible in water.",
    smellDescription: "Characteristic sweet, pleasant, nail-polish remover scent.",
    isUnsaturated: false,
    isNaohSoluble: true,
  },
  {
    id: "OG4",
    group: "carboxylic_acid_aliphatic",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Clear colorless liquid, slightly viscous.",
    smellDescription: "Sharp, pungent, penetrating vinegar-like acid smell.",
    isUnsaturated: false,
    isNaohSoluble: true,
  },
  {
    id: "OG5",
    group: "carboxylic_acid_aromatic",
    physicalState: "crystalline_solid",
    color: "#ffffff",
    appearanceDescription: "White lustrous crystalline flakes / needles.",
    smellDescription: "Faint characteristic balsamic / aromatic odor.",
    isUnsaturated: false,
    isNaohSoluble: true,
  },
  {
    id: "OG6",
    group: "alcohol_primary",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Clear colorless mobile liquid.",
    smellDescription: "Pleasant spirituous / alcoholic aroma.",
    isUnsaturated: false,
    isNaohSoluble: true,
  },
  {
    id: "OG7",
    group: "alcohol_tertiary",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Colorless oily liquid, freezes near 25°C.",
    smellDescription: "Distinct camphor-like aromatic odor.",
    isUnsaturated: false,
    isNaohSoluble: true,
  },
  {
    id: "OG8",
    group: "phenol",
    physicalState: "crystalline_solid",
    color: "#fed7aa",
    appearanceDescription: "Deliquescent needle crystals, slightly pinkish-brown from light exposure.",
    smellDescription: "Pungent, sweet, medicinal carbolic / hospital odor.",
    isUnsaturated: false,
    isNaohSoluble: true,
  },
  {
    id: "OG9",
    group: "primary_amine",
    physicalState: "liquid",
    color: "#fef08a",
    appearanceDescription: "Pale yellow-brown oily liquid, darkening on standing.",
    smellDescription: "Characteristic fishy, disagreeable amine odor.",
    isUnsaturated: false,
    isNaohSoluble: false,
  },
  {
    id: "OG10",
    group: "carboxylic_acid_unsaturated",
    physicalState: "crystalline_solid",
    color: "#ffffff",
    appearanceDescription: "White crystalline powder or fine lustrous needles.",
    smellDescription: "Faint, pleasant, sweetish honey-like balsamic odor.",
    isUnsaturated: true,
    isNaohSoluble: true,
  },
];

export type OrganicReagentId =
  | "2_4_dnp"
  | "tollens"
  | "fehlings"
  | "iodoform"
  | "neutral_fecl3"
  | "nahco3"
  | "litmus_blue"
  | "litmus_red"
  | "lucas"
  | "ceric_ammonium_nitrate"
  | "bromine_water"
  | "ccl4"
  | "naoh_sol"
  | "ethanol"
  | "conc_h2so4_org"
  | "chcl3"
  | "alcoholic_koh"
  | "dil_hcl_org"
  | "nano2_sol"
  | "beta_naphthol_alkaline"
  | "phthalic_anhydride";

export interface OrganicReagentInfo {
  id: OrganicReagentId;
  name: string;
  commonLabel: string;
  liquidColor: string;
}

export const ORGANIC_REAGENTS: OrganicReagentInfo[] = [
  { id: "2_4_dnp", name: "2,4-Dinitrophenylhydrazine", commonLabel: "2,4-DNP Reagent", liquidColor: "#ea580c" },
  { id: "tollens", name: "Tollens' Reagent (Ammoniacal AgNO₃)", commonLabel: "Tollens' Reagent", liquidColor: "#f8fafc" },
  { id: "fehlings", name: "Fehling's Solution (A + B)", commonLabel: "Fehling's Reagent", liquidColor: "#2563eb" },
  { id: "iodoform", name: "Iodine in KI + NaOH", commonLabel: "Iodoform Reagents", liquidColor: "#78350f" },
  { id: "neutral_fecl3", name: "Neutral Ferric Chloride", commonLabel: "Neutral FeCl₃", liquidColor: "#d97706" },
  { id: "nahco3", name: "Sodium Bicarbonate (5% Soln)", commonLabel: "5% NaHCO₃", liquidColor: "#f8fafc" },
  { id: "litmus_blue", name: "Blue Litmus Strip", commonLabel: "Blue Litmus Paper", liquidColor: "#3b82f6" },
  { id: "litmus_red", name: "Red Litmus Strip", commonLabel: "Red Litmus Paper", liquidColor: "#ef4444" },
  { id: "lucas", name: "Lucas Reagent (ZnCl₂ + Conc. HCl)", commonLabel: "Lucas Reagent", liquidColor: "#f8fafc" },
  { id: "ceric_ammonium_nitrate", name: "Ceric Ammonium Nitrate", commonLabel: "CAN Reagent", liquidColor: "#f59e0b" },
  { id: "bromine_water", name: "Bromine Water (Aqueous Br₂)", commonLabel: "Bromine Water", liquidColor: "#b45309" },
  { id: "ccl4", name: "Carbon Tetrachloride Solvent", commonLabel: "CCl₄ Solvent", liquidColor: "rgba(241, 245, 249, 0.4)" },
  { id: "naoh_sol", name: "Sodium Hydroxide Solution (10% NaOH)", commonLabel: "10% NaOH Solution", liquidColor: "#f8fafc" },
  { id: "ethanol", name: "Absolute Ethanol (C₂H₅OH)", commonLabel: "Ethanol (for Ester)", liquidColor: "#f1f5f9" },
  { id: "conc_h2so4_org", name: "Concentrated Sulfuric Acid", commonLabel: "Conc. H₂SO₄", liquidColor: "#e2e8f0" },
  { id: "chcl3", name: "Chloroform (CHCl₃)", commonLabel: "Chloroform (CHCl₃)", liquidColor: "#f8fafc" },
  { id: "alcoholic_koh", name: "Alcoholic Potassium Hydroxide", commonLabel: "Alcoholic KOH", liquidColor: "#fef08a" },
  { id: "dil_hcl_org", name: "Dilute Hydrochloric Acid (Dil. HCl)", commonLabel: "Dilute HCl", liquidColor: "#f8fafc" },
  { id: "nano2_sol", name: "Sodium Nitrite Solution (Cold NaNO₂)", commonLabel: "Cold NaNO₂ Soln", liquidColor: "#eff6ff" },
  { id: "beta_naphthol_alkaline", name: "β-Naphthol in Alkaline Solution", commonLabel: "β-Naphthol (Alkaline)", liquidColor: "#fed7aa" },
  { id: "phthalic_anhydride", name: "Phthalic Anhydride (Solid Powder)", commonLabel: "Phthalic Anhydride", liquidColor: "rgba(244, 244, 245, 0.7)" },
];

export interface OrganicReactionResult {
  liquidColor: string;
  liquidOpacity: number;
  precipitateColor?: string;
  precipitateTexture?: "crystalline" | "curdy" | "dense" | "powder" | "gelatinous";
  hasSilverMirror?: boolean;
  hasEffervescence?: boolean;
  litmusResult?: "turned_red" | "turned_blue" | "no_change";
  turbidityTimeMinutes?: number;
  hasSeparateLayer?: boolean;
  layerType?: "ester_droplets" | "insoluble_globule" | "azo_dye";
  hasFoulOdorWarning?: boolean;
  sensoryDescription: string;
}

export function calculateOrganicReaction(
  compound: OrganicCompoundDefinition,
  reagentId: OrganicReagentId,
  isHeatedInWaterBath: boolean = false,
  options?: {
    allReagents?: Record<string, number>;
    isInIceBath?: boolean;
    wasCooledInIceBath?: boolean;
    wasHeatedInWaterBath?: boolean;
    isShaken?: boolean;
    pouredInto?: "water" | "na2co3" | "naoh";
  }
): OrganicReactionResult {
  const g = compound.group;
  const hasReagent = (r: OrganicReagentId) => !!(options?.allReagents?.[r] || reagentId === r);
  const wasHeated = isHeatedInWaterBath || !!options?.wasHeatedInWaterBath;

  // 1. UNSATURATION TEST: CCl4 + Bromine Water + Shaking
  if (reagentId === "ccl4") {
    return {
      liquidColor: "rgba(241, 245, 249, 0.25)",
      liquidOpacity: 0.3,
      sensoryDescription:
        "Sample dissolves / disperses into the organic CCl₄ solvent layer. Add bromine water dropwise while shaking to test for unsaturation.",
    };
  }

  if (reagentId === "bromine_water") {
    const withCcl4 = !!options?.allReagents?.["ccl4"];
    if (withCcl4) {
      if (!options?.isShaken) {
        return {
          liquidColor: "#b45309",
          liquidOpacity: 0.6,
          hasSeparateLayer: true,
          layerType: "insoluble_globule",
          sensoryDescription:
            "Orange-brown bromine water forms a distinct upper layer over CCl₄. Click 'Shake Tube Thoroughly' to mix.",
        };
      }
      // Shaken in CCl4:
      if (compound.isUnsaturated) {
        return {
          liquidColor: "rgba(255, 255, 255, 0.08)",
          liquidOpacity: 0.15,
          hasSeparateLayer: false,
          sensoryDescription:
            "Upon shaking vigorously, the orange color of the bromine water decolorizes completely, fading to a water-clear, colorless liquid (addition of bromine across the unsaturated carbon-carbon bond).",
        };
      }
      return {
        liquidColor: "#b45309",
        liquidOpacity: 0.55,
        hasSeparateLayer: false,
        sensoryDescription:
          "Even after vigorous shaking, the orange-brown color of bromine persists stubbornly throughout the mixture; no decolorization occurs.",
      };
    }

    // Direct aqueous bromine water
    if (compound.isUnsaturated) {
      return {
        liquidColor: "rgba(255, 255, 255, 0.08)",
        liquidOpacity: 0.15,
        sensoryDescription:
          "Orange-brown color of bromine water is rapidly decolorized on contact, remaining clear and colorless without any precipitate.",
      };
    }
    if (g === "phenol") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.4,
        precipitateColor: "#ffffff",
        precipitateTexture: "crystalline",
        sensoryDescription:
          "The brown color of bromine water is completely discharged, with rapid separation of a white crystalline precipitate with an intense carbolic antiseptic smell.",
      };
    }
    if (g === "primary_amine") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.4,
        precipitateColor: "#fef08a",
        precipitateTexture: "crystalline",
        sensoryDescription:
          "Bromine color discharges, forming a pale yellow-white precipitate.",
      };
    }
    return {
      liquidColor: "#b45309",
      liquidOpacity: 0.4,
      sensoryDescription:
        "Brown color of bromine water is not discharged; no precipitate formed.",
    };
  }

  // 2. NaOH SOLUBILITY TEST & DIRECT ALKALI ADDITION
  if (reagentId === "naoh_sol") {
    if (hasReagent("phthalic_anhydride")) {
      if (wasHeated) {
        if (g === "phenol") {
          return {
            liquidColor: "#f43f5e",
            liquidOpacity: 0.9,
            sensoryDescription:
              "Upon adding dilute NaOH solution to the fused mixture, the solution immediately turns into an intense, brilliant deep pink / magenta-fuchsia coloration throughout (characteristic phthalein dye formation in alkaline solution).",
          };
        }
        return {
          liquidColor: "#f8fafc",
          liquidOpacity: 0.15,
          sensoryDescription:
            "Upon adding dilute NaOH solution to the fused mixture, the contents dissolve to form a clear, completely colorless solution with no pink or magenta coloration.",
        };
      }
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        sensoryDescription:
          "Added dilute NaOH to unheated phthalic anhydride mixture: Without prior heating in the boiling water bath to fuse reactants, no phthalein condensation occurs; solution remains clear and colorless.",
      };
    }

    if (compound.isNaohSoluble) {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.15,
        hasSeparateLayer: false,
        sensoryDescription:
          "The sample dissolves completely and homogeneously into the aqueous NaOH solution, forming a crystal-clear, transparent single-phase liquid.",
      };
    }
    return {
      liquidColor: "#fef08a",
      liquidOpacity: 0.35,
      hasSeparateLayer: true,
      layerType: "insoluble_globule",
      sensoryDescription:
        "The sample does not dissolve in the aqueous NaOH; it remains separated and suspended as an undissolved, immiscible oily globule/layer that does not mix even on shaking.",
    };
  }

  // 3. POUR OUT ACTIONS (Esterification / Phthalein Dye Test)
  if (options?.pouredInto === "water") {
    if (hasReagent("phthalic_anhydride")) {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        precipitateColor: "#ffffff",
        precipitateTexture: "powder",
        sensoryDescription:
          "Contents poured into water: Phthalic anhydride separates out as an insoluble white solid; no fruity odor or colored indicator dye formed.",
      };
    }
    if (g.startsWith("carboxylic_acid")) {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.25,
        hasSeparateLayer: true,
        layerType: "ester_droplets",
        sensoryDescription:
          "On pouring the cooled reaction mixture into cold water, distinct oily droplets of ester separate out and float on the water surface, emitting a sweet, pleasant, fruity apple/ester aroma.",
      };
    }
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.15,
      sensoryDescription:
        "Contents mix into the water without any fruity aroma; no floating ester droplets or upper layer formed.",
    };
  }

  if (options?.pouredInto === "na2co3") {
    if (hasReagent("phthalic_anhydride")) {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        sensoryDescription:
          "Brisk effervescence from acid neutralization. Dilute sodium carbonate does not develop the intense alkaline phthalein coloration.",
      };
    }
    if (g.startsWith("carboxylic_acid")) {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.25,
        hasEffervescence: true,
        hasSeparateLayer: true,
        layerType: "ester_droplets",
        sensoryDescription:
          "Brisk effervescence of CO₂ neutralizes excess acid, and a pleasant, sweet, fruity fragrance is emitted as a distinct upper oily ester layer separates.",
      };
    }
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.15,
      hasEffervescence: true,
      sensoryDescription:
        "Effervescence occurs from unreacted acid neutralization, but no sweet fruity odor or ester layer forms.",
    };
  }

  if (options?.pouredInto === "naoh") {
    if (hasReagent("phthalic_anhydride")) {
      if (wasHeated) {
        if (g === "phenol") {
          return {
            liquidColor: "#f43f5e",
            liquidOpacity: 0.9,
            sensoryDescription:
              "On pouring the cooled fused mixture into dilute NaOH solution, the solution immediately flashes into an intense, brilliant deep pink / magenta-fuchsia coloration throughout (characteristic alkaline phthalein dye formation).",
          };
        }
        return {
          liquidColor: "#f8fafc",
          liquidOpacity: 0.15,
          sensoryDescription:
            "On pouring the cooled mixture into dilute NaOH solution, the contents dissolve to form a clear, completely colorless solution with no pink or magenta coloration.",
        };
      }
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        sensoryDescription:
          "Without prior heating in the boiling water bath to fuse reactants, no phthalein condensation occurred; the mixture dissolves into a clear, colorless liquid with no pink coloration.",
      };
    }
    if (g === "phenol" || compound.isNaohSoluble) {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.15,
        sensoryDescription:
          "Poured contents into dilute NaOH: The sample dissolves smoothly into a clear, single-phase alkaline solution.",
      };
    }
    return {
      liquidColor: "#fef08a",
      liquidOpacity: 0.25,
      hasSeparateLayer: true,
      layerType: "insoluble_globule",
      sensoryDescription:
        "Poured contents into dilute NaOH: The sample does not dissolve; remains separated as immiscible oily globules.",
    };
  }

  // 4. PHTHALEIN DYE TEST: Phthalic Anhydride + Conc. H2SO4 + Water Bath Heat
  if (reagentId === "phthalic_anhydride" || (reagentId === "conc_h2so4_org" && hasReagent("phthalic_anhydride"))) {
    const hasAcid = hasReagent("conc_h2so4_org");
    const hasPhthalic = hasReagent("phthalic_anhydride");
    if (hasAcid && hasPhthalic) {
      if (isHeatedInWaterBath) {
        return {
          liquidColor: g === "phenol" ? "#fbcfe8" : "#f8fafc",
          liquidOpacity: 0.4,
          sensoryDescription:
            g === "phenol"
              ? "The sample fuses and melts smoothly with phthalic anhydride in the presence of conc. H₂SO₄ upon heating in the water bath, forming a clear, faint pinkish/amber translucent melt. Cool to room temperature and pour into dilute NaOH (or add 10% NaOH) to observe alkaline indicator color."
              : "The sample and phthalic anhydride melt in the presence of conc. H₂SO₄ upon heating in the water bath to form a pale translucent liquid melt. Cool to room temperature and pour into dilute NaOH (or add 10% NaOH).",
        };
      }
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.25,
        precipitateColor: "#ffffff",
        precipitateTexture: "powder",
        sensoryDescription:
          "Sample mixed with solid phthalic anhydride powder and concentrated H₂SO₄. Heat the tube in boiling water bath to fuse reactants, then cool and pour into dilute NaOH (or add 10% NaOH).",
      };
    }
    if (hasPhthalic) {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        precipitateColor: "#ffffff",
        precipitateTexture: "powder",
        sensoryDescription:
          "Added solid phthalic anhydride powder to the tube. Add a few drops of concentrated H₂SO₄ as dehydrating catalyst and heat in boiling water bath.",
      };
    }
  }

  // 5. ESTERIFICATION TEST (Ethanol + Conc. H2SO4 + Heat + Cool + Pour Out)
  if (reagentId === "ethanol" || (reagentId === "conc_h2so4_org" && hasReagent("ethanol"))) {
    const hasBoth = hasReagent("ethanol") && hasReagent("conc_h2so4_org");
    if (hasBoth) {
      if (isHeatedInWaterBath) {
        return {
          liquidColor: "#f8fafc",
          liquidOpacity: 0.2,
          sensoryDescription:
            "Reaction mixture warming in hot water bath: Esterification proceeding. Allow to heat for 5–10 minutes, remove and cool to room temperature, then pour into water or Na₂CO₃ solution.",
        };
      }
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        sensoryDescription:
          "Reaction mixture containing sample, ethanol, and conc. H₂SO₄ prepared. Immerse tube in hot boiling water bath to initiate esterification.",
      };
    }
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.15,
      sensoryDescription:
        reagentId === "ethanol"
          ? "Added absolute ethanol (~1 mL) to the tube."
          : "Added concentrated H₂SO₄ carefully down the inner tube wall.",
    };
  }

  if (reagentId === "conc_h2so4_org") {
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.15,
      sensoryDescription: "Added concentrated H₂SO₄ carefully down the inner tube wall.",
    };
  }

  // 4. CARBYLAMINE TEST (CHCl3 + Alcoholic KOH + Gentle Heat)
  if (reagentId === "chcl3" || reagentId === "alcoholic_koh") {
    const hasBoth = hasReagent("chcl3") && hasReagent("alcoholic_koh");
    if (hasBoth) {
      if (isHeatedInWaterBath) {
        if (g === "primary_amine") {
          return {
            liquidColor: "#e2e8f0",
            liquidOpacity: 0.35,
            hasFoulOdorWarning: true,
            sensoryDescription:
              "⚠️ An intensely offensive, suffocating, extremely foul and nauseating isocyanide odor is emitted immediately upon gentle warming. The intolerable, penetrating stench compels you to step back and hold the tube away.",
          };
        }
        return {
          liquidColor: "#f8fafc",
          liquidOpacity: 0.2,
          sensoryDescription:
            "Solution gently warms with mild solvent vapor; no offensive or foul isocyanide odor is produced.",
        };
      }
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        sensoryDescription:
          "Sample mixed with CHCl₃ and alcoholic KOH. Immerse in hot water bath to warm gently and observe odour.",
      };
    }
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.15,
      sensoryDescription:
        reagentId === "chcl3"
          ? "Added chloroform (CHCl₃) to the tube."
          : "Added alcoholic KOH solution to the tube.",
    };
  }

  // 5. DIAZOTISATION & AZO DYE COUPLING TEST (Dil. HCl + Cold NaNO2 + β-Naphthol)
  if (reagentId === "dil_hcl_org") {
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.15,
      sensoryDescription:
        "Sample dissolved in dilute HCl. Place tube in Ice Bath (0°C–5°C) to chill before adding cold NaNO₂.",
    };
  }

  if (reagentId === "nano2_sol") {
    if (options?.isInIceBath || options?.wasCooledInIceBath) {
      return {
        liquidColor: "#eff6ff",
        liquidOpacity: 0.2,
        sensoryDescription:
          "Cold NaNO₂ solution added dropwise while keeping tube ice-cold in the ice bath (< 5°C). Diazonium salt is formed and stabilized. Now add alkaline β-naphthol solution to couple.",
      };
    }
    return {
      liquidColor: "#ca8a04",
      liquidOpacity: 0.35,
      hasEffervescence: true,
      sensoryDescription:
        "⚠️ Added NaNO₂ at room temperature without ice cooling: Rapid effervescence of nitrogen gas bubbles with yellow-brown decomposition. The diazonium salt decomposed above 5°C.",
    };
  }

  if (reagentId === "beta_naphthol_alkaline") {
    const hasDiazoniumSteps = hasReagent("dil_hcl_org") && hasReagent("nano2_sol");
    if (hasDiazoniumSteps) {
      if (g === "primary_amine") {
        if (options?.wasCooledInIceBath) {
          return {
            liquidColor: "#dc2626",
            liquidOpacity: 0.95,
            precipitateColor: "#b91c1c",
            precipitateTexture: "dense",
            layerType: "azo_dye",
            sensoryDescription:
              "Immediate formation of a brilliant, intense scarlet-red / orange-red azo dye precipitate that coats the liquid (confirms primary aromatic amine coupling).",
          };
        }
        return {
          liquidColor: "#78350f",
          liquidOpacity: 0.4,
          sensoryDescription:
            "Muddy yellowish-brown solution with no bright scarlet azo dye precipitate. The diazonium salt had already decomposed because the ice bath cooling step was omitted.",
        };
      }
      return {
        liquidColor: "#fed7aa",
        liquidOpacity: 0.3,
        sensoryDescription:
          "No orange-red azo dye precipitate formed. Solution retains only the pale color of alkaline β-naphthol.",
      };
    }
    return {
      liquidColor: "#fed7aa",
      liquidOpacity: 0.3,
      sensoryDescription: "Alkaline β-naphthol solution added to tube.",
    };
  }

  // EXISTING TESTS
  if (reagentId === "2_4_dnp") {
    if (g.startsWith("aldehyde") || g.startsWith("ketone")) {
      return {
        liquidColor: "#f97316",
        liquidOpacity: 0.6,
        precipitateColor: "#ea580c",
        precipitateTexture: "crystalline",
        sensoryDescription:
          "Immediate appearance of a bright orange-yellow crystalline precipitate that settles distinctly upon standing.",
      };
    }
    return {
      liquidColor: "#ea580c",
      liquidOpacity: 0.25,
      sensoryDescription:
        "Solution retains the orange color of the reagent. No precipitate forms even after warming and shaking.",
    };
  }

  if (reagentId === "tollens") {
    if (g === "aldehyde_aliphatic" || g === "aldehyde_aromatic") {
      if (isHeatedInWaterBath) {
        return {
          liquidColor: "#475569",
          liquidOpacity: 0.5,
          hasSilverMirror: true,
          sensoryDescription:
            "Upon warming in the hot water bath for 3–5 minutes, a shining, highly reflective silver mirror forms cleanly along the inner glass walls of the test tube.",
        };
      }
      return {
        liquidColor: "#94a3b8",
        liquidOpacity: 0.35,
        sensoryDescription:
          "Solution turns greyish-cloudy at room temperature. Needs heating in hot water bath for definitive observation.",
      };
    }
    return {
      liquidColor: "rgba(255,255,255,0.1)",
      liquidOpacity: 0.15,
      hasSilverMirror: false,
      sensoryDescription:
        "No silver mirror or black precipitate formed even upon heating in boiling water bath; solution remains clear.",
    };
  }

  if (reagentId === "fehlings") {
    if (g === "aldehyde_aliphatic") {
      if (isHeatedInWaterBath) {
        return {
          liquidColor: "#991b1b",
          liquidOpacity: 0.8,
          precipitateColor: "#b91c1c",
          precipitateTexture: "dense",
          sensoryDescription:
            "Deep blue color transitions through green to a dense, heavy brick-red precipitate settling at bottom.",
        };
      }
      return {
        liquidColor: "#1d4ed8",
        liquidOpacity: 0.6,
        sensoryDescription:
          "Deep blue mixture at room temperature. Must be heated in hot water bath.",
      };
    }
    return {
      liquidColor: "#1e40af",
      liquidOpacity: 0.7,
      sensoryDescription:
        "Solution remains clear blue. No brick-red precipitate forms even after prolonged heating in water bath.",
    };
  }

  if (reagentId === "iodoform") {
    if (g === "ketone_methyl") {
      return {
        liquidColor: "#fef08a",
        liquidOpacity: 0.6,
        precipitateColor: "#facc15",
        precipitateTexture: "crystalline",
        sensoryDescription:
          "Iodine color discharges, followed by the immediate separation of a fine canary-yellow precipitate with a distinct antiseptic hospital odor.",
      };
    }
    return {
      liquidColor: "#fef08a",
      liquidOpacity: 0.25,
      sensoryDescription:
        "Iodine color fades with NaOH, but no yellow crystalline precipitate forms.",
    };
  }

  if (reagentId === "neutral_fecl3") {
    if (g === "phenol") {
      return {
        liquidColor: "#7e22ce",
        liquidOpacity: 0.85,
        sensoryDescription:
          "Immediate appearance of an intense, brilliant deep violet-purple coloration throughout the solution.",
      };
    }
    if (g === "carboxylic_acid_aliphatic") {
      return {
        liquidColor: "#991b1b",
        liquidOpacity: 0.6,
        sensoryDescription:
          "Deep blood-red coloration (wine-red) produced, which on boiling deposits a reddish-brown basic salt precipitate.",
      };
    }
    if (g === "carboxylic_acid_aromatic" || g === "carboxylic_acid_unsaturated") {
      return {
        liquidColor: "#d97706",
        liquidOpacity: 0.5,
        precipitateColor: "#d4d4d8",
        precipitateTexture: "dense",
        sensoryDescription:
          "Formation of a distinct buff-colored (pale brownish-pink) precipitate.",
      };
    }
    return {
      liquidColor: "#f59e0b",
      liquidOpacity: 0.25,
      sensoryDescription:
        "Solution shows only the yellowish-brown coloration of the added ferric chloride reagent; no characteristic color shift.",
    };
  }

  if (reagentId === "nahco3") {
    if (g.startsWith("carboxylic_acid")) {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        sensoryDescription:
          "Brisk, vigorous effervescence with continuous evolution of a colorless, odorless gas which turns lime water milky.",
      };
    }
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.15,
      hasEffervescence: false,
      sensoryDescription:
        "No effervescence or bubbling observed; sample mixes or floats without reaction.",
    };
  }

  if (reagentId === "litmus_blue") {
    if (g.startsWith("carboxylic_acid") || g === "phenol") {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        litmusResult: "turned_red",
        sensoryDescription:
          "Blue litmus paper strip immediately turns bright red upon contact with the sample.",
      };
    }
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.2,
      litmusResult: "no_change",
      sensoryDescription:
        "Blue litmus paper strip remains blue; no color change.",
    };
  }

  if (reagentId === "litmus_red") {
    if (g === "primary_amine") {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        litmusResult: "turned_blue",
        sensoryDescription:
          "Moist red litmus paper strip turns distinctly blue upon contact with the liquid/vapor.",
      };
    }
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.2,
      litmusResult: "no_change",
      sensoryDescription:
        "Red litmus paper strip remains red; no color change.",
    };
  }

  if (reagentId === "lucas") {
    if (g === "alcohol_tertiary") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.65,
        turbidityTimeMinutes: 0,
        sensoryDescription:
          "Dense white cloudiness / turbidity appears immediately within seconds, followed by separation of an oily upper layer.",
      };
    }
    if (g === "alcohol_primary") {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.15,
        sensoryDescription:
          "Solution remains completely clear and transparent at room temperature even after 20 minutes.",
      };
    }
    return {
      liquidColor: "#f8fafc",
      liquidOpacity: 0.15,
      sensoryDescription: "Solution remains clear at room temperature.",
    };
  }

  if (reagentId === "ceric_ammonium_nitrate") {
    if (g.startsWith("alcohol")) {
      return {
        liquidColor: "#dc2626",
        liquidOpacity: 0.7,
        sensoryDescription:
          "Immediate appearance of a distinct, vibrant pink-red to cherry-red coloration.",
      };
    }
    return {
      liquidColor: "#f59e0b",
      liquidOpacity: 0.25,
      sensoryDescription:
        "No red coloration formed; solution remains the pale yellow/orange of the reagent.",
    };
  }

  return {
    liquidColor: "rgba(255,255,255,0.1)",
    liquidOpacity: 0.2,
    sensoryDescription: "No apparent chemical reaction observed.",
  };
}

// ============================================================================
// SALT DEDUCTION & ANSWER CHECKER UTILITIES
// ============================================================================

export interface SaltDetailInfo {
  formulaFormatted: string;
  name: string;
  cationFormatted: string;
  anionFormatted: string;
}

export const SALT_DETAILS: Record<string, SaltDetailInfo> = {
  NH4Cl: {
    formulaFormatted: "NH₄Cl",
    name: "Ammonium Chloride",
    cationFormatted: "NH₄⁺ (Ammonium)",
    anionFormatted: "Cl⁻ (Chloride)",
  },
  NH4Br: {
    formulaFormatted: "NH₄Br",
    name: "Ammonium Bromide",
    cationFormatted: "NH₄⁺ (Ammonium)",
    anionFormatted: "Br⁻ (Bromide)",
  },
  NH42CO3: {
    formulaFormatted: "(NH₄)₂CO₃",
    name: "Ammonium Carbonate",
    cationFormatted: "NH₄⁺ (Ammonium)",
    anionFormatted: "CO₃²⁻ (Carbonate)",
  },
  CaCO3: {
    formulaFormatted: "CaCO₃",
    name: "Calcium Carbonate",
    cationFormatted: "Ca²⁺ (Calcium)",
    anionFormatted: "CO₃²⁻ (Carbonate)",
  },
  BaCl2: {
    formulaFormatted: "BaCl₂",
    name: "Barium Chloride",
    cationFormatted: "Ba²⁺ (Barium)",
    anionFormatted: "Cl⁻ (Chloride)",
  },
  BaNO32: {
    formulaFormatted: "Ba(NO₃)₂",
    name: "Barium Nitrate",
    cationFormatted: "Ba²⁺ (Barium)",
    anionFormatted: "NO₃⁻ (Nitrate)",
  },
  SrCl2: {
    formulaFormatted: "SrCl₂",
    name: "Strontium Chloride",
    cationFormatted: "Sr²⁺ (Strontium)",
    anionFormatted: "Cl⁻ (Chloride)",
  },
  Al2SO43: {
    formulaFormatted: "Al₂(SO₄)₃",
    name: "Aluminium Sulphate",
    cationFormatted: "Al³⁺ (Aluminium)",
    anionFormatted: "SO₄²⁻ (Sulphate)",
  },
  ZnSO4: {
    formulaFormatted: "ZnSO₄",
    name: "Zinc Sulphate",
    cationFormatted: "Zn²⁺ (Zinc)",
    anionFormatted: "SO₄²⁻ (Sulphate)",
  },
  MgSO4: {
    formulaFormatted: "MgSO₄",
    name: "Magnesium Sulphate",
    cationFormatted: "Mg²⁺ (Magnesium)",
    anionFormatted: "SO₄²⁻ (Sulphate)",
  },
  MgCO3: {
    formulaFormatted: "MgCO₃",
    name: "Magnesium Carbonate",
    cationFormatted: "Mg²⁺ (Magnesium)",
    anionFormatted: "CO₃²⁻ (Carbonate)",
  },
  SrCO3: {
    formulaFormatted: "SrCO₃",
    name: "Strontium Carbonate",
    cationFormatted: "Sr²⁺ (Strontium)",
    anionFormatted: "CO₃²⁻ (Carbonate)",
  },
  PbCH3COO2: {
    formulaFormatted: "Pb(CH₃COO)₂",
    name: "Lead Acetate",
    cationFormatted: "Pb²⁺ (Lead)",
    anionFormatted: "CH₃COO⁻ (Acetate)",
  },
};

export interface SaltCheckResult {
  status: "correct" | "partial_cation" | "partial_anion" | "incorrect" | "empty";
  message: string;
}

export function checkSaltAnswer(
  rawInput: string,
  actualSalt: SaltDefinition
): SaltCheckResult {
  const norm = rawInput.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!norm) {
    return {
      status: "empty",
      message: "Please enter a salt formula or name to verify.",
    };
  }

  const details = SALT_DETAILS[actualSalt.id] || {
    formulaFormatted: actualSalt.formula,
    name: actualSalt.id,
    cationFormatted: actualSalt.cation,
    anionFormatted: actualSalt.anion,
  };

  // Known exact aliases for all 13 school pool salts (including common shorthand notations)
  const EXACT_ALIASES: Record<string, string[]> = {
    NH4Cl: ["nh4cl", "ammoniumchloride"],
    NH4Br: ["nh4br", "ammoniumbromide"],
    NH42CO3: [
      "nh42co3",
      "nh4co3",
      "(nh4)2co3",
      "ammoniumcarbonate",
    ],
    CaCO3: ["caco3", "calciumcarbonate"],
    BaCl2: ["bacl2", "bariumchloride"],
    BaNO32: ["bano32", "ba(no3)2", "bariumnitrate"],
    SrCl2: ["srcl2", "strontiumchloride"],
    Al2SO43: [
      "al2so43",
      "al2(so4)3",
      "al2so42",
      "al2(so4)2",
      "aluminiumsulphate",
      "aluminumsulfate",
      "aluminiumsulfate",
      "aluminumsulphate",
    ],
    ZnSO4: ["znso4", "zincsulphate", "zincsulfate"],
    MgSO4: ["mgso4", "magnesiumsulphate", "magnesiumsulfate"],
    MgCO3: ["mgco3", "magnesiumcarbonate"],
    SrCO3: ["srco3", "strontiumcarbonate"],
    PbCH3COO2: [
      "pbch3coo2",
      "pb(ch3coo)2",
      "leadacetate",
      "leadethanoate",
      "pb(c2h3o2)2",
      "pbc2h3o22",
    ],
  };

  const aliases = EXACT_ALIASES[actualSalt.id] || [];
  if (aliases.some((a) => norm === a.replace(/[^a-z0-9]/g, ""))) {
    return {
      status: "correct",
      message: `🎉 Correct! The unknown salt is ${details.formulaFormatted} (${details.name}). Basic radical: ${details.cationFormatted}, Acid radical: ${details.anionFormatted}.`,
    };
  }

  // Identify guessed cation
  let guessedCation: CationId | null = null;
  if (norm.includes("ammonium") || norm.includes("nh4")) guessedCation = "NH4+";
  else if (norm.includes("calcium") || norm.startsWith("ca")) guessedCation = "Ca2+";
  else if (norm.includes("barium") || norm.startsWith("ba")) guessedCation = "Ba2+";
  else if (norm.includes("strontium") || norm.startsWith("sr")) guessedCation = "Sr2+";
  else if (
    norm.includes("aluminium") ||
    norm.includes("aluminum") ||
    norm.startsWith("al")
  )
    guessedCation = "Al3+";
  else if (norm.includes("zinc") || norm.startsWith("zn")) guessedCation = "Zn2+";
  else if (norm.includes("magnesium") || norm.startsWith("mg")) guessedCation = "Mg2+";
  else if (norm.includes("lead") || norm.startsWith("pb")) guessedCation = "Pb2+";

  // Identify guessed anion
  let guessedAnion: AnionId | null = null;
  if (norm.includes("carbonate") || norm.includes("co3")) guessedAnion = "CO3_2-";
  else if (norm.includes("chloride") || norm.includes("cl")) guessedAnion = "Cl-";
  else if (norm.includes("bromide") || norm.includes("br")) guessedAnion = "Br-";
  else if (norm.includes("nitrate") || norm.includes("no3")) guessedAnion = "NO3-";
  else if (
    norm.includes("sulphate") ||
    norm.includes("sulfate") ||
    norm.includes("so4")
  )
    guessedAnion = "SO4_2-";
  else if (
    norm.includes("acetate") ||
    norm.includes("ethanoate") ||
    norm.includes("ch3coo") ||
    norm.includes("c2h3o2")
  )
    guessedAnion = "CH3COO-";

  if (guessedCation === actualSalt.cation && guessedAnion === actualSalt.anion) {
    return {
      status: "correct",
      message: `🎉 Correct! The unknown salt is ${details.formulaFormatted} (${details.name}). Basic radical: ${details.cationFormatted}, Acid radical: ${details.anionFormatted}.`,
    };
  }

  if (
    guessedCation === actualSalt.cation &&
    guessedAnion &&
    guessedAnion !== actualSalt.anion
  ) {
    return {
      status: "partial_cation",
      message: `⚠️ Partially correct! The basic radical (cation) is correct, but the acid radical (anion) is incorrect. Check your acid radical reactions and confirmatory tests.`,
    };
  }

  if (
    guessedAnion === actualSalt.anion &&
    guessedCation &&
    guessedCation !== actualSalt.cation
  ) {
    return {
      status: "partial_anion",
      message: `⚠️ Partially correct! The acid radical (anion) is correct, but the basic radical (cation) is incorrect. Check your group-wise elimination and confirmatory tests.`,
    };
  }

  return {
    status: "incorrect",
    message: `❌ Incorrect. Neither radical matches your answer. Review your physical observations, flame test, and group elimination tests, then try again!`,
  };
}

// ============================================================================
// ORGANIC DEDUCTION & ANSWER CHECKER UTILITIES
// ============================================================================

export interface OrganicDetailInfo {
  groupFormatted: string;
  name: string;
  structuralFormula: string;
  confirmatoryTests: string;
}

export const ORGANIC_DETAILS: Record<string, OrganicDetailInfo> = {
  OG1: {
    groupFormatted: "Aldehyde (-CHO, Aliphatic)",
    name: "Aliphatic Aldehyde (e.g. Acetaldehyde / Formaldehyde)",
    structuralFormula: "R-CHO",
    confirmatoryTests: "Positive 2,4-DNP (orange ppt), Tollens' silver mirror, and Fehling's red Cu₂O precipitate.",
  },
  OG2: {
    groupFormatted: "Aldehyde (-CHO, Aromatic)",
    name: "Aromatic Aldehyde (e.g. Benzaldehyde)",
    structuralFormula: "Ar-CHO (C₆H₅CHO)",
    confirmatoryTests: "Positive 2,4-DNP (orange ppt), Tollens' silver mirror, negative Fehling's test, pleasant bitter almond odor.",
  },
  OG3: {
    groupFormatted: "Ketone (>C=O, Methyl Ketone)",
    name: "Methyl Ketone (e.g. Acetone / Propanone)",
    structuralFormula: "R-CO-CH₃",
    confirmatoryTests: "Positive 2,4-DNP (orange ppt), negative Tollens', negative Fehling's, positive Iodoform test (canary-yellow CHI₃ ppt).",
  },
  OG4: {
    groupFormatted: "Carboxylic Acid (-COOH, Aliphatic)",
    name: "Aliphatic Carboxylic Acid (e.g. Acetic Acid / Ethanoic Acid)",
    structuralFormula: "R-COOH (CH₃COOH)",
    confirmatoryTests: "Brisk effervescence with 5% NaHCO₃ (CO₂ gas), turns blue litmus paper red, pungent vinegar smell.",
  },
  OG5: {
    groupFormatted: "Carboxylic Acid (-COOH, Aromatic)",
    name: "Aromatic Carboxylic Acid (e.g. Benzoic Acid)",
    structuralFormula: "Ar-COOH (C₆H₅COOH)",
    confirmatoryTests: "Brisk effervescence with 5% NaHCO₃, turns blue litmus red, white crystalline solid flakes/needles.",
  },
  OG6: {
    groupFormatted: "Alcohol (-OH, Primary)",
    name: "Primary Alcohol (e.g. Ethanol)",
    structuralFormula: "R-CH₂-OH",
    confirmatoryTests: "Cherry-red coloration with Ceric Ammonium Nitrate (CAN), neutral to litmus, no turbidity with Lucas reagent at room temperature.",
  },
  OG7: {
    groupFormatted: "Alcohol (-OH, Tertiary)",
    name: "Tertiary Alcohol (e.g. tert-Butyl Alcohol)",
    structuralFormula: "R₃C-OH",
    confirmatoryTests: "Immediate dense white cloudiness/turbidity with Lucas reagent within seconds, positive CAN test.",
  },
  OG8: {
    groupFormatted: "Phenol (Ar-OH, Phenolic group)",
    name: "Phenol / Carbolic Acid",
    structuralFormula: "C₆H₅OH",
    confirmatoryTests: "Intense violet-purple coloration with neutral FeCl₃, brilliant pink/magenta-fuchsia coloration in Phthalein dye test (fused with phthalic anhydride + conc. H₂SO₄, then treated with dil. NaOH), decolourises bromine water with white crystalline ppt, and turns blue litmus red.",
  },
  OG9: {
    groupFormatted: "Primary Amine (-NH₂)",
    name: "Primary Amine (e.g. Aniline)",
    structuralFormula: "R-NH₂ / Ar-NH₂",
    confirmatoryTests: "Basic to moist red litmus paper (turns blue), distinct fishy amine smell, pale yellow precipitate with bromine water.",
  },
  OG10: {
    groupFormatted: "Carboxylic Acid (Unsaturated, Aromatic)",
    name: "Unsaturated Carboxylic Acid (e.g. Cinnamic Acid)",
    structuralFormula: "C₆H₅-CH=CH-COOH",
    confirmatoryTests: "Decolorizes bromine water in CCl₄ without precipitate (addition to C=C double bond), brisk effervescence with 5% NaHCO₃, and sweet fruity ester odor upon esterification with ethanol.",
  },
};

export interface OrganicCheckResult {
  status: "correct" | "partial" | "incorrect" | "empty";
  message: string;
}

export function checkOrganicAnswer(
  rawInput: string,
  actualCompound: OrganicCompoundDefinition
): OrganicCheckResult {
  const norm = rawInput.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!norm) {
    return {
      status: "empty",
      message: "Please enter a functional group or compound name to verify.",
    };
  }

  const details = ORGANIC_DETAILS[actualCompound.id] || {
    groupFormatted: actualCompound.group,
    name: actualCompound.id,
    structuralFormula: "",
    confirmatoryTests: "",
  };

  const g = actualCompound.group;

  // Exact / comprehensive aliases for each organic compound
  const EXACT_ALIASES: Record<string, string[]> = {
    OG1: [
      "aliphaticaldehyde", "aldehyde", "aldehydic", "cho", "rcho",
      "acetaldehyde", "ethanal", "formaldehyde", "methanal"
    ],
    OG2: [
      "aromaticaldehyde", "aldehyde", "aldehydic", "cho", "archo",
      "benzaldehyde", "benzenecarbaldehyde"
    ],
    OG3: [
      "methylketone", "ketone", "ketonic", "carbonyl", "acetone",
      "propanone", "dimethylketone", "co"
    ],
    OG4: [
      "aliphaticcarboxylicacid", "carboxylicacid", "carboxylic", "acid", "cooh",
      "aceticacid", "ethanoicacid", "vinegar"
    ],
    OG5: [
      "aromaticcarboxylicacid", "carboxylicacid", "carboxylic", "acid", "cooh",
      "benzoicacid", "benzenecarboxylicacid"
    ],
    OG6: [
      "primaryalcohol", "1alcohol", "alcohol", "alcoholic", "oh", "ethanol",
      "ethylalcohol", "1degreealcohol"
    ],
    OG7: [
      "tertiaryalcohol", "3alcohol", "alcohol", "alcoholic", "oh",
      "tertbutanol", "tertiarybutanol", "2methylpropan2ol", "3degreealcohol"
    ],
    OG8: [
      "phenol", "phenolic", "phenolicoh", "carbolicacid", "hydroxybenzene",
      "aroh", "benzenol", "phthalein", "phthaleindye", "phthaleindyetest",
      "phthalicanhydride", "phenolphthalein"
    ],
    OG9: [
      "primaryamine", "1amine", "amine", "amino", "nh2", "aniline",
      "benzenamine", "aminobenzene", "1degreeamine"
    ],
    OG10: [
      "cinnamicacid", "cinnamic", "unsaturatedcarboxylicacid", "unsaturatedacid",
      "unsaturated", "c=c", "doublebond", "carboxylicacid", "acid", "cooh",
      "3phenylacrylicacid", "3phenylprop2enoicacid"
    ],
  };

  // 1. Direct exact alias match
  const aliases = EXACT_ALIASES[actualCompound.id] || [];
  if (aliases.some((a) => norm === a.replace(/[^a-z0-9]/g, ""))) {
    return {
      status: "correct",
      message: `🎉 Correct! The unknown sample is an ${details.name} (Functional group: ${details.groupFormatted}). Confirmatory observations: ${details.confirmatoryTests}`,
    };
  }

  // 2. Intelligent Category Matching & Educational Partial Feedback

  // ALDEHYDES
  if (g === "aldehyde_aliphatic") {
    if (norm.includes("aromaticaldehyde") || norm.includes("benzaldehyde")) {
      return {
        status: "partial",
        message: `⚠️ Partially correct! You correctly identified the Aldehyde (-CHO) group, but this sample is an aliphatic aldehyde (it reduces Fehling's solution to red Cu₂O), not an aromatic aldehyde.`,
      };
    }
    if (norm.includes("aldehyde") || norm.includes("cho")) {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Aldehyde (-CHO) functional group (${details.name}). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
    if (norm.includes("ketone") || norm.includes("carbonyl")) {
      return {
        status: "partial",
        message: `⚠️ Close! The compound is a carbonyl compound (gave positive 2,4-DNP), but it reduces Tollens' reagent and Fehling's solution, confirming an Aldehyde (-CHO), not a Ketone.`,
      };
    }
  }

  if (g === "aldehyde_aromatic") {
    if (norm.includes("aliphaticaldehyde") || norm.includes("acetaldehyde") || norm.includes("ethanal")) {
      return {
        status: "partial",
        message: `⚠️ Partially correct! You correctly identified the Aldehyde (-CHO) group, but this sample is an aromatic aldehyde (characteristic bitter almond odor; reduces Tollens' but does NOT reduce Fehling's solution).`,
      };
    }
    if (norm.includes("aldehyde") || norm.includes("cho")) {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Aldehyde (-CHO) functional group (${details.name}). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
    if (norm.includes("ketone") || norm.includes("carbonyl")) {
      return {
        status: "partial",
        message: `⚠️ Close! It is a carbonyl compound (positive 2,4-DNP), but the formation of a silver mirror with Tollens' reagent confirms an Aldehyde (-CHO), not a Ketone.`,
      };
    }
  }

  // KETONES
  if (g === "ketone_methyl") {
    if (norm.includes("ketone") || norm.includes("carbonyl") || norm.includes("acetone")) {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Ketonic (>C=O) functional group (${details.name}). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
    if (norm.includes("aldehyde") || norm.includes("cho")) {
      return {
        status: "partial",
        message: `⚠️ Close! It is a carbonyl compound (positive 2,4-DNP), but it failed both Tollens' silver mirror and Fehling's tests and gave a canary-yellow iodoform precipitate, confirming a Methyl Ketone.`,
      };
    }
  }

  // CARBOXYLIC ACIDS
  if (g === "carboxylic_acid_aliphatic") {
    if (norm.includes("aromatic") || norm.includes("benzoic")) {
      return {
        status: "partial",
        message: `⚠️ Partially correct! You correctly identified the Carboxylic Acid (-COOH) group, but this sample is a liquid aliphatic acid (penetrating vinegar smell), not an aromatic crystalline solid.`,
      };
    }
    if (norm.includes("carboxylic") || norm.includes("acid") || norm.includes("cooh")) {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Carboxylic Acid (-COOH) functional group (${details.name}). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
  }

  if (g === "carboxylic_acid_aromatic") {
    if (norm.includes("aliphatic") || norm.includes("acetic") || norm.includes("ethanoic")) {
      return {
        status: "partial",
        message: `⚠️ Partially correct! You correctly identified the Carboxylic Acid (-COOH) group, but this sample is a white crystalline solid aromatic acid (benzoic acid), not a liquid aliphatic acid.`,
      };
    }
    if (norm.includes("carboxylic") || norm.includes("acid") || norm.includes("cooh")) {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Carboxylic Acid (-COOH) functional group (${details.name}). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
  }

  if (g === "carboxylic_acid_unsaturated") {
    if (norm.includes("cinnamic") || norm.includes("unsaturated")) {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample is an Unsaturated Carboxylic Acid (Cinnamic Acid, C₆H₅-CH=CH-COOH). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
    if (norm.includes("carboxylic") || norm.includes("acid") || norm.includes("cooh")) {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Carboxylic Acid (-COOH) functional group (${details.name}). Note that it also possesses carbon-carbon unsaturation (tested with Br₂/CCl₄).`,
      };
    }
  }

  // ALCOHOLS
  if (g === "alcohol_primary") {
    if (norm.includes("tertiary") || norm.includes("3alcohol") || norm.includes("tert")) {
      return {
        status: "partial",
        message: `⚠️ Partially correct! It is an alcohol (gives a cherry-red CAN response), but it shows no turbidity with Lucas reagent at room temperature, indicating a Primary Alcohol, not a Tertiary Alcohol.`,
      };
    }
    if (norm.includes("alcohol") || norm.includes("hydroxyl") || norm === "oh") {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Alcoholic (-OH) functional group (${details.name}). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
    if (norm.includes("phenol")) {
      return {
        status: "partial",
        message: `⚠️ Close! While both contain -OH, this is a neutral aliphatic primary alcohol (gives cherry-red CAN, neutral to litmus, no reaction with neutral FeCl₃), not a Phenol.`,
      };
    }
  }

  if (g === "alcohol_tertiary") {
    if (norm.includes("primary") || norm.includes("1alcohol") || norm.includes("ethanol")) {
      return {
        status: "partial",
        message: `⚠️ Partially correct! It is an alcohol, but the immediate separation of white cloudiness with Lucas reagent within seconds confirms a Tertiary Alcohol, not a Primary Alcohol.`,
      };
    }
    if (norm.includes("alcohol") || norm.includes("hydroxyl") || norm === "oh") {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Alcoholic (-OH) functional group (${details.name}). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
  }

  // PHENOL
  if (g === "phenol") {
    if (
      norm.includes("phenol") ||
      norm.includes("carbolic") ||
      norm.includes("phthalein") ||
      norm.includes("phthalic")
    ) {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Phenolic (-OH) functional group (${details.name}). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
    if (norm.includes("alcohol")) {
      return {
        status: "partial",
        message: `⚠️ Close! While it possesses an -OH group, it is an acidic aromatic Phenol (turns blue litmus red, deep violet-purple with neutral FeCl₃, and white ppt with bromine water), distinct from aliphatic alcohols.`,
      };
    }
    if (norm.includes("acid")) {
      return {
        status: "partial",
        message: `⚠️ Close! Although weakly acidic to blue litmus paper, it gives no effervescence with 5% NaHCO₃ and gives an intense violet coloration with neutral FeCl₃, confirming a Phenol rather than a Carboxylic Acid.`,
      };
    }
  }

  // PRIMARY AMINE
  if (g === "primary_amine") {
    if (norm.includes("amine") || norm.includes("amino") || norm.includes("aniline") || norm.includes("nh2")) {
      return {
        status: "correct",
        message: `🎉 Correct! The unknown sample contains the Primary Amino (-NH₂) functional group (${details.name}). Confirmatory observations: ${details.confirmatoryTests}`,
      };
    }
  }

  // 3. Fallback incorrect
  return {
    status: "incorrect",
    message: `❌ Incorrect. That does not match the unknown organic functional group. Re-check diagnostic tests (2,4-DNP, Tollens, Fehling, NaHCO₃, Lucas, FeCl₃, Litmus) and review your observations.`,
  };
}

