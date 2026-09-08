// Chemistry Lab Simulation Data & Reaction Engines

export type SectionId = "salt_analysis" | "redox_titration" | "organic_tests";

// ============================================================================
// SECTION 1: SALT ANALYSIS DATA TYPES & REACTION RULES
// ============================================================================

export type CationId =
  | "NH4+"
  | "Pb2+"
  | "Cu2+"
  | "Fe3+"
  | "Al3+"
  | "Zn2+"
  | "Ba2+"
  | "Ca2+"
  | "Sr2+"
  | "Ni2+";

export type AnionId =
  | "CO3_2-"
  | "Cl-"
  | "Br-"
  | "I-"
  | "NO3-"
  | "SO4_2-"
  | "S_2-"
  | "CH3COO-";

export interface SaltDefinition {
  id: string;
  cation: CationId;
  anion: AnionId;
  formula: string;
  appearance: {
    color: string;
    texture: "fine_powder" | "crystalline" | "granular" | "needle_crystals";
    description: string;
  };
  flameTest: {
    colorDirect: string; // CSS color string or description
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
  solubilityInWater: "very_soluble" | "sparingly_soluble" | "insoluble";
  solutionColor: string;
}

export const SALT_DATABASE: SaltDefinition[] = [
  {
    id: "S1_NH4Cl",
    cation: "NH4+",
    anion: "Cl-",
    formula: "NH4Cl",
    appearance: {
      color: "#f8fafc",
      texture: "fine_powder",
      description: "White crystalline powder, uniform texture, dry and hygroscopic.",
    },
    flameTest: {
      colorDirect: "#fbbf24",
      colorCobalt: "transparent",
      description: "No characteristic persistent flame coloration; slight faint golden sparks.",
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
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S2_CuSO4",
    cation: "Cu2+",
    anion: "SO4_2-",
    formula: "CuSO4·5H2O",
    appearance: {
      color: "#2563eb",
      texture: "crystalline",
      description: "Brilliant deep blue translucent rhombic crystals.",
    },
    flameTest: {
      colorDirect: "#06b6d4",
      colorCobalt: "#0284c7",
      description: "Bright persistent bluish-green flame with non-luminous flashes.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "Dirty white / pale grey",
      residueCold: "Dirty white",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "The vibrant blue crystals lose water, crumbling into an amorphous dirty-white powder with droplets of liquid condensing inside the test tube neck.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(59, 130, 246, 0.4)",
  },
  {
    id: "S3_FeCl3",
    cation: "Fe3+",
    anion: "Cl-",
    formula: "FeCl3",
    appearance: {
      color: "#b45309",
      texture: "granular",
      description: "Yellowish-brown deliquescent crystalline flakes.",
    },
    flameTest: {
      colorDirect: "#f59e0b",
      colorCobalt: "transparent",
      description: "No distinctive flame coloration (faint yellow from ambient moisture).",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "Dark reddish-brown",
      residueCold: "Reddish-brown",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Sample melts slightly; pungent choking acidic fumes evolve, leaving a dark reddish-brown residue.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(245, 158, 11, 0.45)",
  },
  {
    id: "S4_PbNO32",
    cation: "Pb2+",
    anion: "NO3-",
    formula: "Pb(NO3)2",
    appearance: {
      color: "#f1f5f9",
      texture: "crystalline",
      description: "White heavy crystalline powder, lustrous milk-white facets.",
    },
    flameTest: {
      colorDirect: "#94a3b8",
      colorCobalt: "transparent",
      description: "Dull pale bluish-white non-persistent flame.",
      hasFlameTest: false,
    },
    dryHeating: {
      gasColor: "#991b1b",
      gasSmell: "Pungent, irritating, suffocating odor",
      residueHot: "Reddish-brown / dark yellow",
      residueCold: "Pale yellow (PbO) fusing into glass",
      decrepitation: true,
      sublimation: false,
      sensoryDescription:
        "Sharp cracking (decrepitation) sounds accompany heating; copious reddish-brown pungent fumes fill the tube, leaving a bright yellow residue that fuses into the glass.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S5_BaCl2",
    cation: "Ba2+",
    anion: "Cl-",
    formula: "BaCl2·2H2O",
    appearance: {
      color: "#ffffff",
      texture: "crystalline",
      description: "White crystalline solid, dense granular particles.",
    },
    flameTest: {
      colorDirect: "#84cc16",
      colorCobalt: "#22c55e",
      description: "Persistent, vivid apple-green flame coloration.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "White",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Loss of water of crystallization accompanied by minor crackles; leaves an opaque dry white anhydrous powder.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S6_CaCl2",
    cation: "Ca2+",
    anion: "Cl-",
    formula: "CaCl2",
    appearance: {
      color: "#f8fafc",
      texture: "granular",
      description: "White deliquescent granules, readily absorbing atmospheric moisture.",
    },
    flameTest: {
      colorDirect: "#ea580c",
      colorCobalt: "#a855f7",
      description: "Characteristic brick-red flame; flashes light purple through cobalt glass.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "White porous",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "White solid swells and foams slightly as moisture is driven off, settling into a white porous lump.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S7_SrNO32",
    cation: "Sr2+",
    anion: "NO3-",
    formula: "Sr(NO3)2",
    appearance: {
      color: "#ffffff",
      texture: "fine_powder",
      description: "Fine white crystalline powder, free-flowing.",
    },
    flameTest: {
      colorDirect: "#e11d48",
      colorCobalt: "#be123c",
      description: "Intense, radiant crimson-red flame; persists through cobalt glass as purple-red.",
      hasFlameTest: true,
    },
    dryHeating: {
      gasColor: "#991b1b",
      residueHot: "White",
      residueCold: "White",
      decrepitation: true,
      sublimation: false,
      sensoryDescription:
        "Decrepitation accompanied by evolution of dense reddish-brown fumes that intensify upon prolonged heating.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S8_ZnSO4",
    cation: "Zn2+",
    anion: "SO4_2-",
    formula: "ZnSO4·7H2O",
    appearance: {
      color: "#ffffff",
      texture: "needle_crystals",
      description: "Colorless needle-like prismatic crystals, efflorescent.",
    },
    flameTest: {
      colorDirect: "#a1a1aa",
      colorCobalt: "transparent",
      description: "No characteristic flame coloration (faint whitish glow).",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "Yellow (ZnO hot)",
      residueCold: "White (ZnO cold)",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Water vapor condenses on upper walls; on strong heating, the residue turns distinctly bright yellow when hot, and completely returns to pure white upon cooling.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S9_Al2SO43",
    cation: "Al3+",
    anion: "SO4_2-",
    formula: "Al2(SO4)3",
    appearance: {
      color: "#f8fafc",
      texture: "fine_powder",
      description: "White lustrous crystalline powder.",
    },
    flameTest: {
      colorDirect: "#71717a",
      colorCobalt: "transparent",
      description: "No distinctive flame coloration.",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "White",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Swells into a porous white mass with release of moisture; remains white when hot and cold.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S10_NiSO4",
    cation: "Ni2+",
    anion: "SO4_2-",
    formula: "NiSO4·6H2O",
    appearance: {
      color: "#10b981",
      texture: "crystalline",
      description: "Emerald green octahedral crystals.",
    },
    flameTest: {
      colorDirect: "#52525b",
      colorCobalt: "transparent",
      description: "No characteristic flame color.",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "Yellow-green / dirty yellow",
      residueCold: "Dirty yellow",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Vivid emerald green crystals lose water of crystallization, turning into a dull yellowish-green anhydrous crust.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(16, 185, 129, 0.35)",
  },
  {
    id: "S11_CH3COONa",
    cation: "NH4+",
    anion: "CH3COO-",
    formula: "CH3COONa·3H2O",
    appearance: {
      color: "#ffffff",
      texture: "crystalline",
      description: "White crystalline powder with faint vinegar-like nuance.",
    },
    flameTest: {
      colorDirect: "#f59e0b",
      colorCobalt: "transparent",
      description: "Persistent golden-yellow flame.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "Black carbonaceous",
      residueCold: "Greyish black",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Melts into a liquid, chars with strong smell of burning sugar/acetone, leaving a black carbonaceous residue.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S12_ZnS",
    cation: "Zn2+",
    anion: "S_2-",
    formula: "ZnS",
    appearance: {
      color: "#e2e8f0",
      texture: "fine_powder",
      description: "Off-white to pale yellowish-grey powder.",
    },
    flameTest: {
      colorDirect: "#71717a",
      colorCobalt: "transparent",
      description: "No distinctive flame coloration.",
      hasFlameTest: false,
    },
    dryHeating: {
      residueHot: "Yellow",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Fumes with choking smell of burning sulphur; residue turns yellow when hot, returning to white when cold.",
    },
    solubilityInWater: "insoluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S13_CaCO3",
    cation: "Ca2+",
    anion: "CO3_2-",
    formula: "CaCO3",
    appearance: {
      color: "#ffffff",
      texture: "fine_powder",
      description: "Fine, chalky, dense white amorphous powder.",
    },
    flameTest: {
      colorDirect: "#ea580c",
      colorCobalt: "#a855f7",
      description: "Brick-red flame flashes when moistened with conc. HCl.",
      hasFlameTest: true,
    },
    dryHeating: {
      residueHot: "White glowing",
      residueCold: "White",
      decrepitation: false,
      sublimation: false,
      sensoryDescription:
        "Glows brightly in the flame (limelight effect); no melting, leaves an infusible white residue.",
    },
    solubilityInWater: "insoluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
  {
    id: "S14_KI",
    cation: "Pb2+",
    anion: "I-",
    formula: "KI",
    appearance: {
      color: "#ffffff",
      texture: "crystalline",
      description: "White cubic crystals, slightly hygroscopic.",
    },
    flameTest: {
      colorDirect: "#c084fc",
      colorCobalt: "#e879f9",
      description: "Pale violet flame coloration visible, especially through cobalt glass as crimson.",
      hasFlameTest: true,
    },
    dryHeating: {
      gasColor: "#9333ea",
      residueHot: "Yellowish brown",
      residueCold: "Yellowish",
      decrepitation: true,
      sublimation: false,
      sensoryDescription:
        "Crackling sounds; dense violet vapours evolve which condense as violet-black metallic crystals on cooler glass walls.",
    },
    solubilityInWater: "very_soluble",
    solutionColor: "rgba(255, 255, 255, 0.1)",
  },
];

export type SaltReagentId =
  | "dil_hcl"
  | "dil_h2so4"
  | "conc_h2so4"
  | "naoh"
  | "nh4oh"
  | "bacl2"
  | "agno3"
  | "ki"
  | "k4fe_cn6"
  | "limewater"
  | "feso4_brownring"
  | "lead_acetate_paper"
  | "amm_oxalate"
  | "dmg"
  | "distilled_water";

export interface ReagentInfo {
  id: SaltReagentId;
  name: string;
  formula: string;
  color: string;
}

export const SALT_REAGENTS: ReagentInfo[] = [
  { id: "dil_hcl", name: "Dilute HCl", formula: "dil. HCl", color: "#f8fafc" },
  { id: "dil_h2so4", name: "Dilute H₂SO₄", formula: "dil. H₂SO₄", color: "#f8fafc" },
  { id: "conc_h2so4", name: "Conc. H₂SO₄", formula: "conc. H₂SO₄", color: "#fef08a" },
  { id: "naoh", name: "Sodium Hydroxide", formula: "NaOH (aq)", color: "#f8fafc" },
  { id: "nh4oh", name: "Ammonium Hydroxide", formula: "NH₄OH (aq)", color: "#f8fafc" },
  { id: "bacl2", name: "Barium Chloride", formula: "BaCl₂ (aq)", color: "#f8fafc" },
  { id: "agno3", name: "Silver Nitrate", formula: "AgNO₃ (aq)", color: "#e2e8f0" },
  { id: "ki", name: "Potassium Iodide", formula: "KI (aq)", color: "#fef08a" },
  { id: "k4fe_cn6", name: "Potassium Ferrocyanide", formula: "K₄[Fe(CN)₆]", color: "#fef08a" },
  { id: "limewater", name: "Fresh Lime Water", formula: "Ca(OH)₂ (aq)", color: "#f8fafc" },
  { id: "feso4_brownring", name: "Fresh FeSO₄", formula: "FeSO₄ (aq)", color: "#bbf7d0" },
  { id: "lead_acetate_paper", name: "Lead Acetate Paper", formula: "(CH₃COO)₂Pb", color: "#ffffff" },
  { id: "amm_oxalate", name: "Ammonium Oxalate", formula: "(NH₄)₂C₂O₄", color: "#f8fafc" },
  { id: "dmg", name: "DMG Reagent", formula: "Dimethylglyoxime", color: "#f8fafc" },
  { id: "distilled_water", name: "Distilled Water", formula: "H₂O", color: "#e0f2fe" },
];

export interface WetReactionResult {
  liquidColor: string;
  liquidOpacity: number;
  precipitateColor?: string;
  precipitateType?: "curdy" | "gelatinous" | "heavy" | "crystalline" | "flocculent" | "fine";
  hasEffervescence: boolean;
  bubbleRate?: number;
  hasBrownRing?: boolean;
  sensoryDescription: string;
  dissolvesInExcess?: boolean;
}

export function calculateSaltReaction(
  salt: SaltDefinition,
  reagentId: SaltReagentId,
  dropCount: number,
  hasWater: boolean,
  hasHeated: boolean = false
): WetReactionResult {
  const { cation, anion } = salt;

  if (reagentId === "dil_hcl") {
    if (anion === "CO3_2-") {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        bubbleRate: 8,
        sensoryDescription:
          "Brisk effervescence of a colorless, odorless gas. Test tube feels slightly chilled. Passing gas into lime water turns it milky.",
      };
    }
    if (anion === "S_2-") {
      return {
        liquidColor: "#e2e8f0",
        liquidOpacity: 0.3,
        hasEffervescence: true,
        bubbleRate: 5,
        sensoryDescription:
          "Effervescence of a colorless gas with intense, characteristic rotten-egg smell. Moist lead acetate paper held over mouth turns black.",
      };
    }
    if (cation === "Pb2+") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.2,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription: hasHeated
          ? "White precipitate dissolves completely on boiling/heating, reappearing as glistening crystals on cooling."
          : "Heavy white precipitate formed, insoluble in cold water.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No visible precipitation or gas evolution observed.",
    };
  }

  if (reagentId === "dil_h2so4") {
    if (anion === "CO3_2-") {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        bubbleRate: 9,
        sensoryDescription:
          "Rapid, vigorous effervescence of a colorless, odorless gas which turns lime water milky.",
      };
    }
    if (anion === "S_2-") {
      return {
        liquidColor: "#cbd5e1",
        liquidOpacity: 0.3,
        hasEffervescence: true,
        bubbleRate: 6,
        sensoryDescription:
          "Brisk evolution of a colorless gas with suffocating rotten-egg odor.",
      };
    }
    if (anion === "CH3COO-") {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "Distinct pungent smell of vinegar (acetic acid) perceived on warming the mixture.",
      };
    }
    if (cation === "Ba2+" || cation === "Sr2+" || cation === "Pb2+") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.2,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "Immediate formation of a dense, heavy white precipitate insoluble on boiling.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No effervescence or visible change.",
    };
  }

  if (reagentId === "conc_h2so4") {
    if (anion === "Cl-") {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        hasEffervescence: true,
        bubbleRate: 4,
        sensoryDescription:
          "Colorless gas with pungent suffocating odor evolved. Dense white fumes form when a glass rod dipped in ammonium hydroxide is held at mouth of tube.",
      };
    }
    if (anion === "NO3-") {
      return {
        liquidColor: "#fef08a",
        liquidOpacity: 0.3,
        hasEffervescence: true,
        bubbleRate: 5,
        sensoryDescription:
          "Pungent reddish-brown fumes evolve slowly, intensifying significantly into dense brown fumes upon warming (or on adding copper turnings).",
      };
    }
    if (anion === "I-") {
      return {
        liquidColor: "#581c87",
        liquidOpacity: 0.7,
        precipitateColor: "#3b0764",
        precipitateType: "fine",
        hasEffervescence: true,
        bubbleRate: 6,
        sensoryDescription:
          "Deep violet vapours evolve rapidly, condensing into shiny black-violet crystals on the upper cooler portions of the test tube. Mixture turns dark brown-black.",
      };
    }
    if (anion === "CH3COO-") {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "Intense, sharp vinegar odor evolved; if ethanol is added and heated, a sweet fruity ester fragrance is detected.",
      };
    }
    return {
      liquidColor: "rgba(255, 255, 255, 0.2)",
      liquidOpacity: 0.3,
      hasEffervescence: false,
      sensoryDescription: "No noticeable gas evolution or coloration.",
    };
  }

  if (reagentId === "naoh") {
    const isExcess = dropCount >= 6;

    if (cation === "NH4+") {
      return {
        liquidColor: "#f8fafc",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "Sharp, choking, pungent ammoniacal smell evolved on warming. Turns moist red litmus paper blue, and gives dense white fumes with conc. HCl rod.",
      };
    }
    if (cation === "Cu2+") {
      return {
        liquidColor: "#38bdf8",
        liquidOpacity: 0.4,
        precipitateColor: "#0284c7",
        precipitateType: "gelatinous",
        hasEffervescence: false,
        sensoryDescription: hasHeated
          ? "Light blue precipitate turns into a dense black precipitate (CuO) upon heating."
          : "Pale light-blue precipitate formed, insoluble in excess sodium hydroxide.",
      };
    }
    if (cation === "Fe3+") {
      return {
        liquidColor: "#78350f",
        liquidOpacity: 0.5,
        precipitateColor: "#9a3412",
        precipitateType: "flocculent",
        hasEffervescence: false,
        sensoryDescription:
          "Bulky reddish-brown precipitate formed immediately, insoluble in excess reagent.",
      };
    }
    if (cation === "Al3+") {
      if (isExcess) {
        return {
          liquidColor: "rgba(255,255,255,0.1)",
          liquidOpacity: 0.15,
          hasEffervescence: false,
          sensoryDescription:
            "Gelatinous white precipitate dissolves completely in excess NaOH to yield a clear colorless solution.",
        };
      }
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.3,
        precipitateColor: "#ffffff",
        precipitateType: "gelatinous",
        hasEffervescence: false,
        sensoryDescription:
          "Gelatinous translucent white precipitate formed. (Notice behavior if further excess drops are added).",
      };
    }
    if (cation === "Zn2+") {
      if (isExcess) {
        return {
          liquidColor: "rgba(255,255,255,0.1)",
          liquidOpacity: 0.15,
          hasEffervescence: false,
          sensoryDescription:
            "White precipitate dissolves readily in excess NaOH, forming a clear transparent solution.",
        };
      }
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.3,
        precipitateColor: "#ffffff",
        precipitateType: "gelatinous",
        hasEffervescence: false,
        sensoryDescription:
          "White gelatinous precipitate separates out.",
      };
    }
    if (cation === "Pb2+") {
      if (isExcess) {
        return {
          liquidColor: "rgba(255,255,255,0.1)",
          liquidOpacity: 0.15,
          hasEffervescence: false,
          sensoryDescription:
            "Chalky white precipitate dissolves in excess sodium hydroxide to form a clear solution.",
        };
      }
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.3,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription: "White precipitate formed.",
      };
    }
    if (cation === "Ni2+") {
      return {
        liquidColor: "#10b981",
        liquidOpacity: 0.4,
        precipitateColor: "#059669",
        precipitateType: "flocculent",
        hasEffervescence: false,
        sensoryDescription:
          "Apple-green precipitate formed, insoluble in excess sodium hydroxide.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate or distinct reaction observed.",
    };
  }

  if (reagentId === "nh4oh") {
    const isExcess = dropCount >= 6;

    if (cation === "Cu2+") {
      if (isExcess) {
        return {
          liquidColor: "#1d4ed8",
          liquidOpacity: 0.85,
          hasEffervescence: false,
          sensoryDescription:
            "Light blue precipitate dissolves completely in excess ammonium hydroxide, yielding a brilliant, intense deep azure-blue (inky-blue) solution.",
        };
      }
      return {
        liquidColor: "#60a5fa",
        liquidOpacity: 0.5,
        precipitateColor: "#38bdf8",
        precipitateType: "gelatinous",
        hasEffervescence: false,
        sensoryDescription:
          "Pale greenish-blue precipitate forms with few drops.",
      };
    }
    if (cation === "Fe3+") {
      return {
        liquidColor: "#78350f",
        liquidOpacity: 0.6,
        precipitateColor: "#9a3412",
        precipitateType: "flocculent",
        hasEffervescence: false,
        sensoryDescription:
          "Reddish-brown precipitate formed, insoluble even in excess ammonium hydroxide.",
      };
    }
    if (cation === "Al3+") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.4,
        precipitateColor: "#ffffff",
        precipitateType: "gelatinous",
        hasEffervescence: false,
        sensoryDescription:
          "Bulky gelatinous white precipitate, completely insoluble in excess ammonium hydroxide.",
      };
    }
    if (cation === "Zn2+") {
      if (isExcess) {
        return {
          liquidColor: "rgba(255,255,255,0.1)",
          liquidOpacity: 0.15,
          hasEffervescence: false,
          sensoryDescription:
            "White precipitate dissolves in excess ammonium hydroxide to form a clear colorless solution.",
        };
      }
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.3,
        precipitateColor: "#ffffff",
        precipitateType: "gelatinous",
        hasEffervescence: false,
        sensoryDescription: "White gelatinous precipitate formed.",
      };
    }
    if (cation === "Ni2+") {
      if (isExcess) {
        return {
          liquidColor: "#0284c7",
          liquidOpacity: 0.7,
          hasEffervescence: false,
          sensoryDescription:
            "Green precipitate dissolves in excess ammonium hydroxide, producing a deep lavender-blue / violet-blue solution.",
        };
      }
      return {
        liquidColor: "#34d399",
        liquidOpacity: 0.4,
        precipitateColor: "#059669",
        precipitateType: "flocculent",
        hasEffervescence: false,
        sensoryDescription: "Pale green precipitate forms on initial addition.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed.",
    };
  }

  if (reagentId === "bacl2") {
    if (anion === "SO4_2-") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.3,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "Heavy, dense, milky-white precipitate formed immediately. Insoluble in dilute HCl or dilute HNO3 even on boiling.",
      };
    }
    if (anion === "CO3_2-") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.3,
        precipitateColor: "#ffffff",
        precipitateType: "curdy",
        hasEffervescence: false,
        sensoryDescription:
          "White precipitate forms, which dissolves with effervescence upon adding dilute HCl.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed; solution remains clear.",
    };
  }

  if (reagentId === "agno3") {
    if (anion === "Cl-") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.3,
        precipitateColor: "#f8fafc",
        precipitateType: "curdy",
        hasEffervescence: false,
        sensoryDescription:
          "Curdy white precipitate forms instantly. Insoluble in dilute HNO₃, but readily and completely dissolves in ammonium hydroxide.",
      };
    }
    if (anion === "I-") {
      return {
        liquidColor: "#fef08a",
        liquidOpacity: 0.4,
        precipitateColor: "#facc15",
        precipitateType: "curdy",
        hasEffervescence: false,
        sensoryDescription:
          "Bright canary-yellow curdy precipitate formed. Completely insoluble in both dilute HNO₃ and ammonium hydroxide.",
      };
    }
    if (anion === "Br-") {
      return {
        liquidColor: "#fef9c3",
        liquidOpacity: 0.35,
        precipitateColor: "#fef08a",
        precipitateType: "curdy",
        hasEffervescence: false,
        sensoryDescription:
          "Pale yellow (cream-colored) precipitate formed, sparingly soluble in ammonium hydroxide.",
      };
    }
    if (anion === "CO3_2-") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.3,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "White precipitate formed, turning yellowish-brown on heating.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed.",
    };
  }

  if (reagentId === "ki") {
    if (cation === "Pb2+") {
      return {
        liquidColor: "#facc15",
        liquidOpacity: 0.6,
        precipitateColor: "#eab308",
        precipitateType: "crystalline",
        hasEffervescence: false,
        sensoryDescription: hasHeated
          ? "Yellow precipitate dissolves in boiling water into a colorless solution; upon cooling under tap water, brilliant glistening golden spangles (golden spangle test) separate out."
          : "Striking bright yellow precipitate formed immediately.",
      };
    }
    if (cation === "Cu2+") {
      return {
        liquidColor: "#78350f",
        liquidOpacity: 0.8,
        precipitateColor: "#451a03",
        precipitateType: "flocculent",
        hasEffervescence: false,
        sensoryDescription:
          "Mixture turns dense brown-black with precipitate; addition of hypo turns it into a clean white precipitate.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed.",
    };
  }

  if (reagentId === "k4fe_cn6") {
    if (cation === "Fe3+") {
      return {
        liquidColor: "#1e3a8a",
        liquidOpacity: 0.9,
        precipitateColor: "#172554",
        precipitateType: "flocculent",
        hasEffervescence: false,
        sensoryDescription:
          "Intense, brilliant Prussian blue precipitate / coloration produced instantly.",
      };
    }
    if (cation === "Cu2+") {
      return {
        liquidColor: "#451a03",
        liquidOpacity: 0.8,
        precipitateColor: "#78350f",
        precipitateType: "flocculent",
        hasEffervescence: false,
        sensoryDescription:
          "Characteristic dense chocolate-brown precipitate formed immediately.",
      };
    }
    if (cation === "Zn2+") {
      return {
        liquidColor: "#f1f5f9",
        liquidOpacity: 0.4,
        precipitateColor: "#cbd5e1",
        precipitateType: "gelatinous",
        hasEffervescence: false,
        sensoryDescription:
          "Bluish-white gelatinous precipitate formed.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No characteristic precipitate or color change.",
    };
  }

  if (reagentId === "limewater") {
    if (anion === "CO3_2-") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.6,
        precipitateColor: "#ffffff",
        precipitateType: "curdy",
        hasEffervescence: false,
        sensoryDescription:
          "Clear solution turns distinctly turbid and milky white. If gas is passed in excess, the milkiness dissolves and the liquid turns clear.",
      };
    }
    return {
      liquidColor: "rgba(255,255,255,0.1)",
      liquidOpacity: 0.15,
      hasEffervescence: false,
      sensoryDescription: "Solution remains clear and transparent.",
    };
  }

  if (reagentId === "feso4_brownring") {
    if (anion === "NO3-") {
      return {
        liquidColor: "#84cc16",
        liquidOpacity: 0.3,
        hasBrownRing: true,
        hasEffervescence: false,
        sensoryDescription:
          "Upon slowly trickling conc. H₂SO₄ down the tilted side of the test tube, a distinct, sharply defined dark brown ring forms at the junction of the two liquid layers.",
      };
    }
    return {
      liquidColor: "#bbf7d0",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "Pale greenish mixture; no dark ring formed at the liquid junction.",
    };
  }

  if (reagentId === "lead_acetate_paper") {
    if (anion === "S_2-") {
      return {
        liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
        liquidOpacity: 0.2,
        hasEffervescence: false,
        sensoryDescription:
          "Moist lead acetate paper held in the escaping gas turns silvery-black with a metallic sheen.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "Paper strip remains white with no discoloration.",
    };
  }

  if (reagentId === "amm_oxalate") {
    if (cation === "Ca2+") {
      return {
        liquidColor: "#ffffff",
        liquidOpacity: 0.4,
        precipitateColor: "#ffffff",
        precipitateType: "heavy",
        hasEffervescence: false,
        sensoryDescription:
          "White crystalline precipitate forms readily, insoluble in dilute acetic acid but soluble in dilute mineral acids.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No precipitate formed.",
    };
  }

  if (reagentId === "dmg") {
    if (cation === "Ni2+") {
      return {
        liquidColor: "#e11d48",
        liquidOpacity: 0.85,
        precipitateColor: "#be123c",
        precipitateType: "flocculent",
        hasEffervescence: false,
        sensoryDescription:
          "In presence of NH₄OH, a brilliant, voluminous rosy-red (scarlet red) precipitate forms immediately.",
      };
    }
    return {
      liquidColor: hasWater ? salt.solutionColor : "rgba(255,255,255,0.1)",
      liquidOpacity: 0.2,
      hasEffervescence: false,
      sensoryDescription: "No rosy precipitate observed.",
    };
  }

  return {
    liquidColor: salt.solutionColor,
    liquidOpacity: 0.3,
    hasEffervescence: false,
    sensoryDescription:
      salt.solubilityInWater === "very_soluble"
        ? "Salt dissolves readily on shaking to produce a clear solution."
        : "Salt does not dissolve readily; settles as undissolved particles at the bottom.",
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
}

export const ORGANIC_UNKNOWN_POOL: OrganicCompoundDefinition[] = [
  {
    id: "OG1",
    group: "aldehyde_aliphatic",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Colorless mobile liquid, volatile with vapor mist at room temperature.",
    smellDescription: "Pungent, suffocating, sharply penetrating odor.",
  },
  {
    id: "OG2",
    group: "aldehyde_aromatic",
    physicalState: "liquid",
    color: "#fef9c3",
    appearanceDescription: "Pale yellowish oily liquid with high refractive index.",
    smellDescription: "Characteristic pleasant bitter almond fragrance.",
  },
  {
    id: "OG3",
    group: "ketone_methyl",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Clear colorless volatile liquid, miscible in water.",
    smellDescription: "Characteristic sweet, pleasant, nail-polish remover scent.",
  },
  {
    id: "OG4",
    group: "carboxylic_acid_aliphatic",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Clear colorless liquid, slightly viscous.",
    smellDescription: "Sharp, pungent, penetrating vinegar-like acid smell.",
  },
  {
    id: "OG5",
    group: "carboxylic_acid_aromatic",
    physicalState: "crystalline_solid",
    color: "#ffffff",
    appearanceDescription: "White lustrous crystalline flakes / needles.",
    smellDescription: "Faint characteristic balsamic / aromatic odor.",
  },
  {
    id: "OG6",
    group: "alcohol_primary",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Clear colorless mobile liquid.",
    smellDescription: "Pleasant spirituous / alcoholic aroma.",
  },
  {
    id: "OG7",
    group: "alcohol_tertiary",
    physicalState: "liquid",
    color: "#ffffff",
    appearanceDescription: "Colorless oily liquid, freezes near 25°C.",
    smellDescription: "Distinct camphor-like aromatic odor.",
  },
  {
    id: "OG8",
    group: "phenol",
    physicalState: "crystalline_solid",
    color: "#fed7aa",
    appearanceDescription: "Deliquescent needle crystals, slightly pinkish-brown from light exposure.",
    smellDescription: "Pungent, sweet, medicinal carbolic / hospital odor.",
  },
  {
    id: "OG9",
    group: "primary_amine",
    physicalState: "liquid",
    color: "#fef08a",
    appearanceDescription: "Pale yellow-brown oily liquid, darkening on standing.",
    smellDescription: "Characteristic fishy, disagreeable amine odor.",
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
  | "bromine_water";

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
  { id: "bromine_water", name: "Bromine Water", commonLabel: "Bromine Water", liquidColor: "#b45309" },
];

export interface OrganicReactionResult {
  liquidColor: string;
  liquidOpacity: number;
  precipitateColor?: string;
  precipitateTexture?: "crystalline" | "curdy" | "dense" | "powder";
  hasSilverMirror?: boolean;
  hasEffervescence?: boolean;
  litmusResult?: "turned_red" | "turned_blue" | "no_change";
  turbidityTimeMinutes?: number;
  sensoryDescription: string;
}

export function calculateOrganicReaction(
  compound: OrganicCompoundDefinition,
  reagentId: OrganicReagentId,
  isHeatedInWaterBath: boolean = false
): OrganicReactionResult {
  const g = compound.group;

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
    if (g === "carboxylic_acid_aromatic") {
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

  if (reagentId === "bromine_water") {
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

  return {
    liquidColor: "rgba(255,255,255,0.1)",
    liquidOpacity: 0.2,
    sensoryDescription: "No apparent chemical reaction observed.",
  };
}
