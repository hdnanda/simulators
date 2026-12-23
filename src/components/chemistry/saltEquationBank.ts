// Centralized Salt Analysis Reaction Database & Context-Aware Equation Resolver
// Single source of truth for both Mode A (Observed Reactions) and Mode B (Complete Viva Practice).
// All question titles and observable phenomena are strictly neutral and never reveal unknown ion identities.

import { SaltDefinition, SaltReagentId } from "./chemistryData";

export interface EquationQuestionItem {
  key: string; // Unique key for deduplication & progress tracking (e.g. `${reactionId}::${contextKey}`)
  reactionId: string;
  questionTitle: string; // Neutral title (never names unknown ion or product)
  phenomenon: string; // Neutral observable phenomenon
  molecularEquation: string; // Preferred balanced molecular equation for reveal
  netIonicEquation: string; // Canonical balanced net ionic equation
  acceptedAlternatives: string[]; // Additional accepted balanced textbook notations (shown on reveal when non-empty)
  acceptedEquations: string[]; // Full list passed to deterministic validator
}

export type SaltReactionId =
  // Acidic radicals
  | "carbonate_acid_evolution"
  | "limewater_precipitation"
  | "limewater_excess_co2"
  | "chloride_acid_evolution"
  | "chloride_nh4oh_fumes"
  | "chloride_silver_precipitation"
  | "chloride_silver_ammonia_dissolution"
  | "chromyl_chloride_evolution"
  | "chromyl_chloride_naoh_absorption"
  | "chromyl_chloride_lead_precipitate"
  | "bromide_acid_evolution"
  | "bromide_conc_h2so4_oxidation"
  | "bromide_silver_precipitation"
  | "bromide_chlorine_water"
  | "nitrate_brown_ring_reduction"
  | "nitrate_brown_ring_complex"
  | "nitrate_copper_turnings"
  | "sulphate_barium_precipitation"
  | "sulphate_lead_precipitation"
  | "acetate_dilute_acid"
  | "acetate_esterification"
  | "acetate_fecl3_complex"
  | "acetate_fecl3_hydrolysis"
  // Basic radicals
  | "ammonium_naoh_evolution"
  | "ammonium_hcl_fumes"
  | "ammonium_nessler"
  | "lead_chloride_precipitation"
  | "lead_iodide_precipitation"
  | "lead_chromate_precipitation"
  | "lead_chromate_naoh_dissolution"
  | "lead_sulphide_precipitation"
  | "lead_naoh_precipitation"
  | "lead_naoh_excess_dissolution"
  | "aluminium_hydroxide_precipitation"
  | "aluminium_hydroxide_naoh_dissolution"
  | "zinc_sulphide_precipitation"
  | "zinc_sulphide_acid_dissolution"
  | "zinc_ferrocyanide_precipitation"
  | "zinc_hydroxide_precipitation"
  | "zinc_hydroxide_naoh_dissolution"
  | "group5_carbonate_precipitation"
  | "group5_carbonate_acetic_dissolution"
  | "barium_chromate_precipitation"
  | "strontium_sulphate_precipitation"
  | "calcium_oxalate_precipitation"
  | "magnesium_ammonium_phosphate"
  | "magnesium_hydroxide_precipitation";

export interface SaltReactionContext {
  reagentUsed?: SaltReagentId;
  solvent?: "none" | "water" | "dil_hcl";
  inPbCl2Context?: boolean; // Pb2+ precipitate formed with HCl prior to KI/K2CrO4/H2S
  inAcetateMedium?: boolean; // Group V carbonate dissolved in dil. CH3COOH
  inAcidOsContext?: boolean; // Carbonate / insoluble salt dissolved in dil. HCl for OS
}

export interface SaltReactionEvent {
  uid: string;
  key: string;
  reactionId: SaltReactionId;
  tubeId: number;
  saltId: string;
  context: SaltReactionContext;
}

function getSaltFormulaForEquation(salt: SaltDefinition): string {
  switch (salt.id) {
    case "NH42CO3":
      return "(NH4)2CO3";
    case "BaNO32":
      return "Ba(NO3)2";
    case "Al2SO43":
      return "Al2(SO4)3";
    case "PbCH3COO2":
      return "Pb(CH3COO)2";
    default:
      return salt.formula;
  }
}

/**
 * Resolves the exact EquationQuestionItem for a given reactionId, salt, and chemical context.
 * Returns null if the reaction does not apply to this specimen.
 */
export function buildSaltEquationQuestion(
  reactionId: SaltReactionId,
  salt: SaltDefinition,
  context: SaltReactionContext = {},
  mode: "observed" | "viva" = "observed"
): EquationQuestionItem | null {
  const { cation, anion } = salt;
  const f = getSaltFormulaForEquation(salt);

  const contextSuffix =
    context.reagentUsed === "dil_hcl"
      ? "hcl"
      : context.reagentUsed === "dil_h2so4" || context.reagentUsed === "conc_h2so4"
      ? "h2so4"
      : context.inPbCl2Context
      ? "pbcl2"
      : context.inAcetateMedium
      ? "acetate"
      : "std";

  const makeItem = (
    title: string,
    phenomenon: string,
    molecularEquation: string,
    netIonicEquation: string,
    alternatives: string[] = [],
    customKeySuffix?: string
  ): EquationQuestionItem => {
    const allAccepted = Array.from(
      new Set([molecularEquation, netIonicEquation, ...alternatives].filter(Boolean))
    );
    return {
      key: `${reactionId}::${customKeySuffix ?? contextSuffix}`,
      reactionId,
      questionTitle: title,
      phenomenon,
      molecularEquation,
      netIonicEquation,
      acceptedAlternatives: alternatives,
      acceptedEquations: allAccepted,
    };
  };

  // ── ACIDIC RADICALS ──────────────────────────────────────────────────────────

  if (reactionId === "carbonate_acid_evolution") {
    if (anion !== "CO3_2-") return null;
    const hclMolMap: Record<string, string> = {
      NH42CO3: "(NH4)2CO3 + 2HCl -> 2NH4Cl + CO2 + H2O",
      CaCO3: "CaCO3 + 2HCl -> CaCl2 + CO2 + H2O",
      SrCO3: "SrCO3 + 2HCl -> SrCl2 + CO2 + H2O",
      MgCO3: "MgCO3 + 2HCl -> MgCl2 + CO2 + H2O",
    };
    const h2so4MolMap: Record<string, string> = {
      NH42CO3: "(NH4)2CO3 + H2SO4 -> (NH4)2SO4 + CO2 + H2O",
      CaCO3: "CaCO3 + H2SO4 -> CaSO4 + CO2 + H2O",
      SrCO3: "SrCO3 + H2SO4 -> SrSO4 + CO2 + H2O",
      MgCO3: "MgCO3 + H2SO4 -> MgSO4 + CO2 + H2O",
    };
    const net = "CO3^2- + 2H^+ -> CO2 + H2O";
    if (mode === "observed" && context.reagentUsed === "dil_hcl") {
      return makeItem(
        "Addition of dilute HCl",
        "Brisk effervescence of a colourless, odourless gas with dissolution of solid.",
        hclMolMap[salt.id],
        net,
        [],
        "hcl"
      );
    }
    if (mode === "observed" && (context.reagentUsed === "dil_h2so4" || context.reagentUsed === "conc_h2so4")) {
      return makeItem(
        context.reagentUsed === "conc_h2so4" ? "Addition of concentrated H₂SO₄" : "Addition of dilute H₂SO₄",
        "Brisk effervescence of a colourless, odourless gas.",
        h2so4MolMap[salt.id],
        net,
        [],
        "h2so4"
      );
    }
    // Viva mode: accept both H2SO4 and HCl molecular forms
    return makeItem(
      "Reaction with dilute acid (dil. H₂SO₄ / dil. HCl)",
      "Brisk effervescence of a colourless, odourless gas.",
      h2so4MolMap[salt.id],
      net,
      [hclMolMap[salt.id]],
      "viva"
    );
  }

  if (reactionId === "limewater_precipitation") {
    if (anion !== "CO3_2-") return null;
    return makeItem(
      "Passage of evolved gas into lime water",
      "Clear lime water turned milky.",
      "Ca(OH)2 + CO2 -> CaCO3 + H2O",
      "Ca^2+ + 2OH^- + CO2 -> CaCO3 + H2O",
      [],
      "stage1"
    );
  }

  if (reactionId === "limewater_excess_co2") {
    if (anion !== "CO3_2-") return null;
    return makeItem(
      "Continued passage of excess gas into milky lime water",
      "The white milkiness disappeared, leaving a clear colourless solution.",
      "CaCO3 + CO2 + H2O -> Ca(HCO3)2",
      "CaCO3 + CO2 + H2O -> Ca^2+ + 2HCO3^-",
      [],
      "stage2"
    );
  }

  if (reactionId === "chloride_acid_evolution") {
    if (anion !== "Cl-") return null;
    const molMap: Record<string, { primary: string; alts: string[] }> = {
      NH4Cl: {
        primary: "NH4Cl + H2SO4 -> NH4HSO4 + HCl",
        alts: ["2NH4Cl + H2SO4 -> (NH4)2SO4 + 2HCl"],
      },
      BaCl2: {
        primary: "BaCl2 + H2SO4 -> BaSO4 + 2HCl",
        alts: [],
      },
      SrCl2: {
        primary: "SrCl2 + H2SO4 -> SrSO4 + 2HCl",
        alts: [],
      },
    };
    const m = molMap[salt.id];
    return makeItem(
      "Treatment with concentrated H₂SO₄",
      "A colourless gas with a pungent, suffocating odour evolved.",
      m.primary,
      "Cl^- + H^+ -> HCl",
      [...m.alts, "Cl^- + H2SO4 -> HCl + HSO4^-", "2Cl^- + H2SO4 -> 2HCl + SO4^2-"],
      "std"
    );
  }

  if (reactionId === "chloride_nh4oh_fumes") {
    if (anion !== "Cl-") return null;
    return makeItem(
      "Holding glass rod dipped in NH₄OH near evolved acid fumes",
      "Dense white fumes formed around the glass rod.",
      "NH3 + HCl -> NH4Cl",
      "NH3 + HCl -> NH4Cl",
      ["NH4OH + HCl -> NH4Cl + H2O"],
      "std"
    );
  }

  if (reactionId === "chloride_silver_precipitation") {
    if (anion !== "Cl-") return null;
    const molMap: Record<string, string> = {
      NH4Cl: "NH4Cl + AgNO3 -> AgCl + NH4NO3",
      BaCl2: "BaCl2 + 2AgNO3 -> 2AgCl + Ba(NO3)2",
      SrCl2: "SrCl2 + 2AgNO3 -> 2AgCl + Sr(NO3)2",
    };
    return makeItem(
      "Addition of silver nitrate (AgNO₃) solution",
      "A curdy white precipitate formed immediately.",
      molMap[salt.id],
      "Ag^+ + Cl^- -> AgCl",
      [],
      "std"
    );
  }

  if (reactionId === "chloride_silver_ammonia_dissolution") {
    if (anion !== "Cl-") return null;
    return makeItem(
      "Addition of excess NH₄OH to the curdy white precipitate",
      "The curdy white precipitate dissolved completely to yield a clear solution.",
      "AgCl + 2NH4OH -> [Ag(NH3)2]Cl + 2H2O",
      "AgCl + 2NH3 -> [Ag(NH3)2]^+ + Cl^-",
      ["AgCl + 2NH3 -> [Ag(NH3)2]Cl"],
      "std"
    );
  }

  if (reactionId === "chromyl_chloride_evolution") {
    if (anion !== "Cl-") return null;
    const molMap: Record<string, { primary: string; alts: string[] }> = {
      NH4Cl: {
        primary: "4NH4Cl + K2Cr2O7 + 3H2SO4 -> 2CrO2Cl2 + 2(NH4)2SO4 + K2SO4 + 3H2O",
        alts: ["4NH4Cl + K2Cr2O7 + 6H2SO4 -> 2CrO2Cl2 + 4NH4HSO4 + 2KHSO4 + 3H2O"],
      },
      BaCl2: {
        primary: "2BaCl2 + K2Cr2O7 + 3H2SO4 -> 2CrO2Cl2 + 2BaSO4 + K2SO4 + 3H2O",
        alts: ["2BaCl2 + K2Cr2O7 + 6H2SO4 -> 2CrO2Cl2 + 2Ba(HSO4)2 + 2KHSO4 + 3H2O"],
      },
      SrCl2: {
        primary: "2SrCl2 + K2Cr2O7 + 3H2SO4 -> 2CrO2Cl2 + 2SrSO4 + K2SO4 + 3H2O",
        alts: ["2SrCl2 + K2Cr2O7 + 6H2SO4 -> 2CrO2Cl2 + 2Sr(HSO4)2 + 2KHSO4 + 3H2O"],
      },
    };
    const m = molMap[salt.id];
    return makeItem(
      "Heating with solid K₂Cr₂O₇ and concentrated H₂SO₄ (Stage 1)",
      "Reddish-orange vapours evolved upon heating.",
      m.primary,
      "4Cl^- + Cr2O7^2- + 6H^+ -> 2CrO2Cl2 + 3H2O",
      m.alts,
      "stage1"
    );
  }

  if (reactionId === "chromyl_chloride_naoh_absorption") {
    if (anion !== "Cl-") return null;
    return makeItem(
      "Passing reddish-orange vapours into NaOH solution (Stage 2)",
      "The solution turned bright yellow.",
      "CrO2Cl2 + 4NaOH -> Na2CrO4 + 2NaCl + 2H2O",
      "CrO2Cl2 + 4OH^- -> CrO4^2- + 2Cl^- + 2H2O",
      [],
      "stage2"
    );
  }

  if (reactionId === "chromyl_chloride_lead_precipitate") {
    if (anion !== "Cl-") return null;
    return makeItem(
      "Acidifying yellow solution with CH₃COOH and adding lead acetate (Stage 3)",
      "A bright canary-yellow precipitate formed.",
      "Na2CrO4 + Pb(CH3COO)2 -> PbCrO4 + 2CH3COONa",
      "Pb^2+ + CrO4^2- -> PbCrO4",
      [],
      "stage3"
    );
  }

  if (reactionId === "bromide_acid_evolution") {
    if (anion !== "Br-") return null;
    return makeItem(
      "Initial acid reaction with concentrated H₂SO₄ (Stage 1)",
      "Acidic vapour forms initially prior to redox oxidation.",
      "NH4Br + H2SO4 -> NH4HSO4 + HBr",
      "Br^- + H^+ -> HBr",
      ["2NH4Br + H2SO4 -> (NH4)2SO4 + 2HBr", "Br^- + H2SO4 -> HBr + HSO4^-"],
      "stage1"
    );
  }

  if (reactionId === "bromide_conc_h2so4_oxidation") {
    if (anion !== "Br-") return null;
    return makeItem(
      "Oxidation by concentrated H₂SO₄ (Stage 2)",
      "Copious reddish-brown pungent vapours evolved.",
      "2NH4Br + 2H2SO4 -> (NH4)2SO4 + Br2 + SO2 + 2H2O",
      "2Br^- + SO4^2- + 4H^+ -> Br2 + SO2 + 2H2O",
      ["2HBr + H2SO4 -> Br2 + SO2 + 2H2O", "2NH4Br + 3H2SO4 -> 2NH4HSO4 + Br2 + SO2 + 2H2O"],
      "stage2"
    );
  }

  if (reactionId === "bromide_silver_precipitation") {
    if (anion !== "Br-") return null;
    return makeItem(
      "Addition of silver nitrate (AgNO₃) solution",
      "A pale-yellow / cream precipitate formed, sparingly soluble in excess NH₄OH.",
      "NH4Br + AgNO3 -> AgBr + NH4NO3",
      "Ag^+ + Br^- -> AgBr",
      [],
      "std"
    );
  }

  if (reactionId === "bromide_chlorine_water") {
    if (anion !== "Br-") return null;
    return makeItem(
      "Addition of chlorine water and CCl₄ with shaking",
      "The lower organic layer turned an intense orange-brown.",
      "2NH4Br + Cl2 -> 2NH4Cl + Br2",
      "Cl2 + 2Br^- -> Br2 + 2Cl^-",
      [],
      "std"
    );
  }

  if (reactionId === "nitrate_brown_ring_reduction") {
    if (anion !== "NO3-") return null;
    return makeItem(
      "Addition of fresh FeSO₄ and concentrated H₂SO₄ (Reduction stage)",
      "Reaction takes place at the acidified interface prior to ring formation.",
      "Ba(NO3)2 + 6FeSO4 + 4H2SO4 -> BaSO4 + 3Fe2(SO4)3 + 2NO + 4H2O",
      "NO3^- + 3Fe^2+ + 4H^+ -> NO + 3Fe^3+ + 2H2O",
      ["2HNO3 + 6FeSO4 + 3H2SO4 -> 3Fe2(SO4)3 + 2NO + 4H2O"],
      "stage1"
    );
  }

  if (reactionId === "nitrate_brown_ring_complex") {
    if (anion !== "NO3-") return null;
    return makeItem(
      "Formation of the dark brown ring at the liquid junction (Complex stage)",
      "A sharp, distinct dark brown ring formed at the interface between the two layers.",
      "FeSO4 + NO -> [Fe(NO)]SO4",
      "[Fe(H2O)6]^2+ + NO -> [Fe(H2O)5(NO)]^2+ + H2O",
      ["[Fe(H2O)6]^2+ + NO -> [Fe(H2O)5NO]^2+ + H2O", "FeSO4 + NO -> Fe(NO)SO4"],
      "stage2"
    );
  }

  if (reactionId === "nitrate_copper_turnings") {
    if (anion !== "NO3-") return null;
    return makeItem(
      "Heating with copper turnings and concentrated H₂SO₄",
      "Dense reddish-brown fumes evolved and the solution turned bright bluish-green.",
      "Cu + Ba(NO3)2 + 2H2SO4 -> CuSO4 + BaSO4 + 2NO2 + 2H2O",
      "Cu + 4H^+ + 2NO3^- -> Cu^2+ + 2NO2 + 2H2O",
      ["Cu + 4HNO3 -> Cu(NO3)2 + 2NO2 + 2H2O"],
      "std"
    );
  }

  if (reactionId === "sulphate_barium_precipitation") {
    if (anion !== "SO4_2-") return null;
    const molMap: Record<string, string> = {
      Al2SO43: "Al2(SO4)3 + 3BaCl2 -> 3BaSO4 + 2AlCl3",
      ZnSO4: "ZnSO4 + BaCl2 -> BaSO4 + ZnCl2",
      MgSO4: "MgSO4 + BaCl2 -> BaSO4 + MgCl2",
    };
    return makeItem(
      "Addition of barium chloride (BaCl₂) solution",
      "A dense white precipitate formed immediately, insoluble in dilute HCl.",
      molMap[salt.id],
      "Ba^2+ + SO4^2- -> BaSO4",
      [],
      "std"
    );
  }

  if (reactionId === "sulphate_lead_precipitation") {
    if (anion !== "SO4_2-") return null;
    const molMap: Record<string, string> = {
      Al2SO43: "Al2(SO4)3 + 3Pb(CH3COO)2 -> 3PbSO4 + 2Al(CH3COO)3",
      ZnSO4: "ZnSO4 + Pb(CH3COO)2 -> PbSO4 + Zn(CH3COO)2",
      MgSO4: "MgSO4 + Pb(CH3COO)2 -> PbSO4 + Mg(CH3COO)2",
    };
    return makeItem(
      "Addition of lead acetate solution",
      "A dense white precipitate formed.",
      molMap[salt.id],
      "Pb^2+ + SO4^2- -> PbSO4",
      [],
      "std"
    );
  }

  if (reactionId === "acetate_dilute_acid") {
    if (anion !== "CH3COO-") return null;
    return makeItem(
      "Treatment with dilute H₂SO₄ in the cold",
      "A sharp, penetrating vinegar-like smell evolved.",
      "Pb(CH3COO)2 + H2SO4 -> PbSO4 + 2CH3COOH",
      "CH3COO^- + H^+ -> CH3COOH",
      ["2CH3COO^- + 2H^+ -> 2CH3COOH"],
      "std"
    );
  }

  if (reactionId === "acetate_esterification") {
    if (anion !== "CH3COO-") return null;
    return makeItem(
      "Gentle warming with ethanol and concentrated H₂SO₄",
      "A pleasant, sweet fruity fragrance was perceived.",
      "CH3COOH + C2H5OH <=> CH3COOC2H5 + H2O",
      "CH3COOH + C2H5OH -> CH3COOC2H5 + H2O",
      [
        "CH3COOH + CH3CH2OH <=> CH3COOCH2CH3 + H2O",
        "CH3COOH + CH3CH2OH -> CH3COOCH2CH3 + H2O",
      ],
      "std"
    );
  }

  if (reactionId === "acetate_fecl3_complex") {
    if (anion !== "CH3COO-") return null;
    return makeItem(
      "Addition of neutral ferric chloride (FeCl₃) solution (Cold)",
      "An intense, deep blood-red coloration developed immediately.",
      "3Pb(CH3COO)2 + 2FeCl3 -> 2Fe(CH3COO)3 + 3PbCl2",
      "6CH3COO^- + 3Fe^3+ + 2H2O -> [Fe3(OH)2(CH3COO)6]^+ + 2H^+",
      [
        "3CH3COO^- + Fe^3+ -> Fe(CH3COO)3",
        "FeCl3 + 3CH3COOH -> Fe(CH3COO)3 + 3HCl",
      ],
      "stage1"
    );
  }

  if (reactionId === "acetate_fecl3_hydrolysis") {
    if (anion !== "CH3COO-") return null;
    return makeItem(
      "Boiling the blood-red solution with water",
      "A reddish-brown precipitate formed, leaving a nearly colourless supernatant.",
      "Fe(CH3COO)3 + 2H2O -> Fe(OH)2(CH3COO) + 2CH3COOH",
      "[Fe3(OH)2(CH3COO)6]^+ + 4H2O -> 3Fe(OH)2(CH3COO) + 3CH3COOH + H^+",
      [],
      "stage2"
    );
  }

  // ── BASIC RADICALS ───────────────────────────────────────────────────────────

  if (reactionId === "ammonium_naoh_evolution") {
    if (cation !== "NH4+") return null;
    const molMap: Record<string, string> = {
      NH4Cl: "NH4Cl + NaOH -> NaCl + NH3 + H2O",
      NH4Br: "NH4Br + NaOH -> NaBr + NH3 + H2O",
      NH42CO3: "(NH4)2CO3 + 2NaOH -> Na2CO3 + 2NH3 + 2H2O",
    };
    return makeItem(
      "Heating with sodium hydroxide (NaOH) solution",
      "A colourless gas with a sharp, pungent choking smell evolved.",
      molMap[salt.id],
      "NH4^+ + OH^- -> NH3 + H2O",
      [],
      "std"
    );
  }

  if (reactionId === "ammonium_hcl_fumes") {
    if (cation !== "NH4+") return null;
    return makeItem(
      "Holding glass rod dipped in conc. HCl near mouth of heated tube",
      "Dense billowing white fumes formed around the glass rod.",
      "NH3 + HCl -> NH4Cl",
      "NH3 + HCl -> NH4Cl",
      [],
      "std"
    );
  }

  if (reactionId === "ammonium_nessler") {
    if (cation !== "NH4+") return null;
    const molMap: Record<string, string> = {
      NH4Cl: "NH4Cl + 2K2[HgI4] + 4KOH -> HgO·Hg(NH2)I + 7KI + KCl + 3H2O",
      NH4Br: "NH4Br + 2K2[HgI4] + 4KOH -> HgO·Hg(NH2)I + 7KI + KBr + 3H2O",
      NH42CO3: "(NH4)2CO3 + 4K2[HgI4] + 8KOH -> 2HgO·Hg(NH2)I + 14KI + K2CO3 + 6H2O",
    };
    // Note: in (NH4)2CO3 above, 2HgO·Hg(NH2)I parses as 2*(HgO + Hg(NH2)I) if written 2(HgO·Hg(NH2)I)
    const molFixed =
      salt.id === "NH42CO3"
        ? "NH3 + 2K2[HgI4] + 3KOH -> HgO·Hg(NH2)I + 7KI + 2H2O"
        : molMap[salt.id];
    return makeItem(
      "Addition of Nessler's reagent (alkaline K₂[HgI₄])",
      "A dense chocolate reddish-brown precipitate formed immediately.",
      molFixed,
      "NH4^+ + 2[HgI4]^2- + 4OH^- -> HgO·Hg(NH2)I + 7I^- + 3H2O",
      [
        "NH3 + 2[HgI4]^2- + 3OH^- -> HgO·Hg(NH2)I + 7I^- + 2H2O",
        "NH3 + 2K2[HgI4] + 3KOH -> HgO·Hg(NH2)I + 7KI + 2H2O",
        "NH4Cl + 2K2[HgI4] + 4NaOH -> HgO·Hg(NH2)I + 4KI + 3NaI + NaCl + 3H2O",
      ],
      "std"
    );
  }

  if (reactionId === "lead_chloride_precipitation") {
    if (cation !== "Pb2+") return null;
    return makeItem(
      "Addition of dilute HCl",
      "A heavy chalky white precipitate formed.",
      "Pb(CH3COO)2 + 2HCl -> PbCl2 + 2CH3COOH",
      "Pb^2+ + 2Cl^- -> PbCl2",
      [],
      "std"
    );
  }

  if (reactionId === "lead_iodide_precipitation") {
    if (cation !== "Pb2+") return null;
    const net = "Pb^2+ + 2I^- -> PbI2";
    const osMol = "Pb(CH3COO)2 + 2KI -> PbI2 + 2CH3COOK";
    const pbCl2Mol = "PbCl2 + 2KI -> PbI2 + 2KCl";

    if (mode === "observed" && context.inPbCl2Context) {
      return makeItem(
        "Addition of potassium iodide (KI) to the white Group I precipitate",
        "A brilliant canary-yellow precipitate formed.",
        pbCl2Mol,
        net,
        [],
        "pbcl2"
      );
    }
    if (mode === "observed") {
      return makeItem(
        "Addition of potassium iodide (KI) solution",
        "A brilliant canary-yellow precipitate formed.",
        osMol,
        net,
        [],
        "os"
      );
    }
    return makeItem(
      "Addition of potassium iodide (KI) solution",
      "A brilliant canary-yellow precipitate formed.",
      osMol,
      net,
      [pbCl2Mol],
      "viva"
    );
  }

  if (reactionId === "lead_chromate_precipitation") {
    if (cation !== "Pb2+") return null;
    const osMol = "Pb(CH3COO)2 + K2CrO4 -> PbCrO4 + 2CH3COOK";
    const pbCl2Mol = "PbCl2 + K2CrO4 -> PbCrO4 + 2KCl";
    if (mode === "observed" && context.inPbCl2Context) {
      return makeItem(
        "Addition of potassium chromate (K₂CrO₄) to the Group I precipitate",
        "A bright canary-yellow precipitate formed.",
        pbCl2Mol,
        "Pb^2+ + CrO4^2- -> PbCrO4",
        [],
        "pbcl2"
      );
    }
    return makeItem(
      "Addition of potassium chromate (K₂CrO₄) solution",
      "A bright canary-yellow precipitate formed, insoluble in dilute acetic acid.",
      osMol,
      "Pb^2+ + CrO4^2- -> PbCrO4",
      mode === "viva" ? [pbCl2Mol] : [],
      mode === "viva" ? "viva" : "os"
    );
  }

  if (reactionId === "lead_chromate_naoh_dissolution") {
    if (cation !== "Pb2+") return null;
    return makeItem(
      "Addition of excess NaOH to the yellow chromate precipitate",
      "The yellow precipitate dissolved completely to yield a clear yellow liquid.",
      "PbCrO4 + 4NaOH -> Na2[Pb(OH)4] + Na2CrO4",
      "PbCrO4 + 4OH^- -> [Pb(OH)4]^2- + CrO4^2-",
      ["PbCrO4 + 4NaOH -> Na2PbO2 + Na2CrO4 + 2H2O"],
      "std"
    );
  }

  if (reactionId === "lead_sulphide_precipitation") {
    if (cation !== "Pb2+") return null;
    const osMol = "Pb(CH3COO)2 + H2S -> PbS + 2CH3COOH";
    const pbCl2Mol = "PbCl2 + H2S -> PbS + 2HCl";
    return makeItem(
      "Passing H₂S gas / water through the solution",
      "A dense, heavy black precipitate formed immediately.",
      context.inPbCl2Context ? pbCl2Mol : osMol,
      "Pb^2+ + S^2- -> PbS",
      mode === "viva" ? [pbCl2Mol, "Pb^2+ + H2S -> PbS + 2H^+"] : ["Pb^2+ + H2S -> PbS + 2H^+"],
      context.inPbCl2Context ? "pbcl2" : "os"
    );
  }

  if (reactionId === "lead_naoh_precipitation") {
    if (cation !== "Pb2+") return null;
    return makeItem(
      "Initial addition of NaOH solution",
      "A chalky white precipitate formed.",
      "Pb(CH3COO)2 + 2NaOH -> Pb(OH)2 + 2CH3COONa",
      "Pb^2+ + 2OH^- -> Pb(OH)2",
      [],
      "stage1"
    );
  }

  if (reactionId === "lead_naoh_excess_dissolution") {
    if (cation !== "Pb2+") return null;
    return makeItem(
      "Addition of excess NaOH to the white precipitate",
      "The white precipitate dissolved completely to form a clear, colourless solution.",
      "Pb(OH)2 + 2NaOH -> Na2[Pb(OH)4]",
      "Pb(OH)2 + 2OH^- -> [Pb(OH)4]^2-",
      ["Pb(OH)2 + 2NaOH -> Na2PbO2 + 2H2O", "Pb(OH)2 + 2OH^- -> PbO2^2- + 2H2O"],
      "stage2"
    );
  }

  if (reactionId === "aluminium_hydroxide_precipitation") {
    if (cation !== "Al3+") return null;
    return makeItem(
      "Addition of NH₄OH in the presence of solid NH₄Cl",
      "A voluminous, translucent white gelatinous precipitate formed.",
      "Al2(SO4)3 + 6NH4OH -> 2Al(OH)3 + 3(NH4)2SO4",
      "Al^3+ + 3OH^- -> Al(OH)3",
      [
        "Al^3+ + 3NH3 + 3H2O -> Al(OH)3 + 3NH4^+",
        "Al^3+ + 3NH4OH -> Al(OH)3 + 3NH4^+",
        "Al2(SO4)3 + 6NH3 + 6H2O -> 2Al(OH)3 + 3(NH4)2SO4",
      ],
      "stage1"
    );
  }

  if (reactionId === "aluminium_hydroxide_naoh_dissolution") {
    if (cation !== "Al3+") return null;
    return makeItem(
      "Addition of excess NaOH to the white gelatinous precipitate",
      "The white gelatinous precipitate dissolved completely to yield a crystal-clear solution.",
      "Al(OH)3 + NaOH -> NaAlO2 + 2H2O",
      "Al(OH)3 + OH^- -> [Al(OH)4]^-",
      ["Al(OH)3 + NaOH -> Na[Al(OH)4]", "Al(OH)3 + OH^- -> AlO2^- + 2H2O"],
      "stage2"
    );
  }

  if (reactionId === "zinc_sulphide_precipitation") {
    if (cation !== "Zn2+") return null;
    return makeItem(
      "Passing H₂S in ammoniacal medium (NH₄Cl + NH₄OH)",
      "A dull white / greyish-white flocculent precipitate formed.",
      "ZnSO4 + H2S + 2NH4OH -> ZnS + (NH4)2SO4 + 2H2O",
      "Zn^2+ + S^2- -> ZnS",
      [
        "Zn^2+ + H2S + 2OH^- -> ZnS + 2H2O",
        "Zn^2+ + H2S + 2NH3 -> ZnS + 2NH4^+",
        "Zn^2+ + H2S + 2NH4OH -> ZnS + 2NH4^+ + 2H2O",
        "ZnSO4 + (NH4)2S -> ZnS + (NH4)2SO4",
      ],
      "stage1"
    );
  }

  if (reactionId === "zinc_sulphide_acid_dissolution") {
    if (cation !== "Zn2+") return null;
    return makeItem(
      "Addition of dilute HCl to the greyish-white precipitate",
      "The precipitate dissolved with evolution of a gas having a rotten-egg smell.",
      "ZnS + 2HCl -> ZnCl2 + H2S",
      "ZnS + 2H^+ -> Zn^2+ + H2S",
      [],
      "stage2"
    );
  }

  if (reactionId === "zinc_ferrocyanide_precipitation") {
    if (cation !== "Zn2+") return null;
    return makeItem(
      "Addition of potassium ferrocyanide (K₄[Fe(CN)₆]) solution",
      "A distinct bluish-white precipitate formed.",
      "2ZnSO4 + K4[Fe(CN)6] -> Zn2[Fe(CN)6] + 2K2SO4",
      "2Zn^2+ + [Fe(CN)6]^4- -> Zn2[Fe(CN)6]",
      [
        "3Zn^2+ + 2[Fe(CN)6]^4- + 2K^+ -> K2Zn3[Fe(CN)6]2",
        "3ZnSO4 + 2K4[Fe(CN)6] -> K2Zn3[Fe(CN)6]2 + 3K2SO4",
      ],
      "std"
    );
  }

  if (reactionId === "zinc_hydroxide_precipitation") {
    if (cation !== "Zn2+") return null;
    return makeItem(
      "Initial dropwise addition of NaOH solution",
      "A white flocculent precipitate formed.",
      "ZnSO4 + 2NaOH -> Zn(OH)2 + Na2SO4",
      "Zn^2+ + 2OH^- -> Zn(OH)2",
      [],
      "stage1"
    );
  }

  if (reactionId === "zinc_hydroxide_naoh_dissolution") {
    if (cation !== "Zn2+") return null;
    return makeItem(
      "Addition of excess NaOH to the white precipitate",
      "The white precipitate dissolved completely to form a clear, colourless solution.",
      "Zn(OH)2 + 2NaOH -> Na2ZnO2 + 2H2O",
      "Zn(OH)2 + 2OH^- -> [Zn(OH)4]^2-",
      ["Zn(OH)2 + 2NaOH -> Na2[Zn(OH)4]", "Zn(OH)2 + 2OH^- -> ZnO2^2- + 2H2O"],
      "stage2"
    );
  }

  if (reactionId === "group5_carbonate_precipitation") {
    if (cation !== "Ba2+" && cation !== "Sr2+" && cation !== "Ca2+") return null;
    const osSpecies =
      salt.id === "BaCl2"
        ? "BaCl2"
        : salt.id === "BaNO32"
        ? "Ba(NO3)2"
        : salt.id === "SrCl2" || salt.id === "SrCO3"
        ? "SrCl2"
        : "CaCl2";
    const cationSym = cation === "Ba2+" ? "Ba" : cation === "Sr2+" ? "Sr" : "Ca";
    const net = `${cationSym}^2+ + CO3^2- -> ${cationSym}CO3`;
    const mol =
      salt.id === "BaNO32"
        ? "Ba(NO3)2 + (NH4)2CO3 -> BaCO3 + 2NH4NO3"
        : `${osSpecies} + (NH4)2CO3 -> ${cationSym}CO3 + 2NH4Cl`;

    return makeItem(
      "Addition of ammonium carbonate in presence of NH₄Cl and NH₄OH",
      "A dense, heavy white precipitate formed.",
      mol,
      net,
      [],
      "std"
    );
  }

  if (reactionId === "group5_carbonate_acetic_dissolution") {
    if (cation !== "Ba2+" && cation !== "Sr2+" && cation !== "Ca2+") return null;
    const sym = cation === "Ba2+" ? "Ba" : cation === "Sr2+" ? "Sr" : "Ca";
    return makeItem(
      "Dissolving the white precipitate in dilute acetic acid",
      "The white precipitate dissolved completely with mild effervescence.",
      `${sym}CO3 + 2CH3COOH -> ${sym}(CH3COO)2 + CO2 + H2O`,
      `${sym}CO3 + 2CH3COOH -> ${sym}^2+ + 2CH3COO^- + CO2 + H2O`,
      [`${sym}CO3 + 2H^+ -> ${sym}^2+ + CO2 + H2O`],
      "std"
    );
  }

  if (reactionId === "barium_chromate_precipitation") {
    if (cation !== "Ba2+") return null;
    const acMol = "Ba(CH3COO)2 + K2CrO4 -> BaCrO4 + 2CH3COOK";
    const osMol =
      salt.id === "BaNO32"
        ? "Ba(NO3)2 + K2CrO4 -> BaCrO4 + 2KNO3"
        : "BaCl2 + K2CrO4 -> BaCrO4 + 2KCl";

    return makeItem(
      "Addition of potassium chromate (K₂CrO₄) solution",
      "A bright canary-yellow precipitate formed immediately.",
      context.inAcetateMedium || mode === "viva" ? acMol : osMol,
      "Ba^2+ + CrO4^2- -> BaCrO4",
      mode === "viva" ? [osMol] : [],
      context.inAcetateMedium ? "acetate" : mode === "viva" ? "viva" : "os"
    );
  }

  if (reactionId === "strontium_sulphate_precipitation") {
    if (cation !== "Sr2+") return null;
    const acMol = "Sr(CH3COO)2 + (NH4)2SO4 -> SrSO4 + 2CH3COONH4";
    const osMol = "SrCl2 + (NH4)2SO4 -> SrSO4 + 2NH4Cl";

    return makeItem(
      "Addition of ammonium sulphate with warming and scratching",
      "A white crystalline precipitate formed.",
      context.inAcetateMedium || mode === "viva" ? acMol : osMol,
      "Sr^2+ + SO4^2- -> SrSO4",
      mode === "viva" ? [osMol] : [],
      context.inAcetateMedium ? "acetate" : mode === "viva" ? "viva" : "os"
    );
  }

  if (reactionId === "calcium_oxalate_precipitation") {
    if (cation !== "Ca2+") return null;
    const acMol = "Ca(CH3COO)2 + (NH4)2C2O4 -> CaC2O4 + 2CH3COONH4";
    const osMol = "CaCl2 + (NH4)2C2O4 -> CaC2O4 + 2NH4Cl";

    return makeItem(
      "Addition of ammonium oxalate solution",
      "A dense, heavy white precipitate formed immediately.",
      context.inAcetateMedium || mode === "viva" ? acMol : osMol,
      "Ca^2+ + C2O4^2- -> CaC2O4",
      mode === "viva" ? [osMol] : [],
      context.inAcetateMedium ? "acetate" : mode === "viva" ? "viva" : "os"
    );
  }

  if (reactionId === "magnesium_ammonium_phosphate") {
    if (cation !== "Mg2+") return null;
    const osMolAnhyd =
      salt.id === "MgSO4"
        ? "MgSO4 + Na2HPO4 + NH4OH -> MgNH4PO4 + Na2SO4 + H2O"
        : "MgCl2 + Na2HPO4 + NH4OH -> MgNH4PO4 + 2NaCl + H2O";
    const osMolHyd =
      salt.id === "MgSO4"
        ? "MgSO4 + Na2HPO4 + NH4OH + 5H2O -> MgNH4PO4·6H2O + Na2SO4"
        : "MgCl2 + Na2HPO4 + NH4OH + 5H2O -> MgNH4PO4·6H2O + 2NaCl";

    return makeItem(
      "Addition of Na₂HPO₄ with NH₄Cl/NH₄OH and scratching the tube walls",
      "A fine white crystalline precipitate formed along the scratched walls.",
      osMolAnhyd,
      "Mg^2+ + NH4^+ + HPO4^2- + OH^- -> MgNH4PO4 + H2O",
      [
        osMolHyd,
        "Mg^2+ + NH4^+ + HPO4^2- + OH^- + 5H2O -> MgNH4PO4·6H2O",
        salt.id === "MgSO4"
          ? "MgSO4 + Na2HPO4 + NH3 + 6H2O -> MgNH4PO4·6H2O + Na2SO4"
          : "MgCl2 + Na2HPO4 + NH3 + 6H2O -> MgNH4PO4·6H2O + 2NaCl",
      ],
      "std"
    );
  }

  if (reactionId === "magnesium_hydroxide_precipitation") {
    if (cation !== "Mg2+") return null;
    const osMol =
      salt.id === "MgSO4"
        ? "MgSO4 + 2NaOH -> Mg(OH)2 + Na2SO4"
        : "MgCl2 + 2NaOH -> Mg(OH)2 + 2NaCl";
    return makeItem(
      "Precipitation reaction with sodium hydroxide (NaOH) solution",
      "A white gelatinous precipitate insoluble in excess NaOH.",
      osMol,
      "Mg^2+ + 2OH^- -> Mg(OH)2",
      [],
      "std"
    );
  }

  return null;
}

const ALL_SALT_REACTION_IDS: SaltReactionId[] = [
  // Acidic
  "carbonate_acid_evolution",
  "limewater_precipitation",
  "limewater_excess_co2",
  "chloride_acid_evolution",
  "chloride_nh4oh_fumes",
  "chloride_silver_precipitation",
  "chloride_silver_ammonia_dissolution",
  "chromyl_chloride_evolution",
  "chromyl_chloride_naoh_absorption",
  "chromyl_chloride_lead_precipitate",
  "bromide_acid_evolution",
  "bromide_conc_h2so4_oxidation",
  "bromide_silver_precipitation",
  "bromide_chlorine_water",
  "nitrate_brown_ring_reduction",
  "nitrate_brown_ring_complex",
  "nitrate_copper_turnings",
  "sulphate_barium_precipitation",
  "sulphate_lead_precipitation",
  "acetate_dilute_acid",
  "acetate_esterification",
  "acetate_fecl3_complex",
  "acetate_fecl3_hydrolysis",
  // Basic
  "ammonium_naoh_evolution",
  "ammonium_hcl_fumes",
  "ammonium_nessler",
  "lead_chloride_precipitation",
  "lead_iodide_precipitation",
  "lead_chromate_precipitation",
  "lead_chromate_naoh_dissolution",
  "lead_sulphide_precipitation",
  "lead_naoh_precipitation",
  "lead_naoh_excess_dissolution",
  "aluminium_hydroxide_precipitation",
  "aluminium_hydroxide_naoh_dissolution",
  "zinc_sulphide_precipitation",
  "zinc_sulphide_acid_dissolution",
  "zinc_ferrocyanide_precipitation",
  "zinc_hydroxide_precipitation",
  "zinc_hydroxide_naoh_dissolution",
  "group5_carbonate_precipitation",
  "group5_carbonate_acetic_dissolution",
  "barium_chromate_precipitation",
  "strontium_sulphate_precipitation",
  "calcium_oxalate_precipitation",
  "magnesium_ammonium_phosphate",
  "magnesium_hydroxide_precipitation",
];

/**
 * Generates the complete syllabus-level Mode B Viva Practice question pool for the given salt.
 */
export function getCompleteVivaQuestionsForSalt(salt: SaltDefinition): EquationQuestionItem[] {
  const items: EquationQuestionItem[] = [];
  for (const rId of ALL_SALT_REACTION_IDS) {
    const q = buildSaltEquationQuestion(rId, salt, {}, "viva");
    if (q) items.push(q);
  }
  return items;
}
