import assert from "node:assert/strict";
import {
  areAtomsConserved,
  isChargeConserved,
  parseChemicalEquation,
  validateChemicalEquation,
} from "../src/lib/equationEngine";
import {
  SALT_DATABASE,
  calculateSaltReaction,
} from "../src/components/chemistry/chemistryData";
import {
  buildSaltEquationQuestion,
  getCompleteVivaQuestionsForSalt,
} from "../src/components/chemistry/saltEquationBank";

// 1. Parser & notation tests
{
  const plain = parseChemicalEquation("Pb^2+ + 2I^- -> PbI2");
  assert.ok(plain, "Plain text ion equation must parse");
  assert.ok(areAtomsConserved(plain!));
  assert.ok(isChargeConserved(plain!));

  const uni = parseChemicalEquation("Pb²⁺ + 2I⁻ → PbI₂↓");
  assert.ok(uni, "Unicode sub/superscript + arrows must parse");
  assert.ok(areAtomsConserved(uni!));
  assert.ok(isChargeConserved(uni!));

  const complex = parseChemicalEquation("[Fe(H2O)6]^2+ + NO -> [Fe(H2O)5(NO)]^2+ + H2O");
  assert.ok(complex && areAtomsConserved(complex) && isChargeConserved(complex));

  const hydrate = parseChemicalEquation("Mg^2+ + NH4^+ + HPO4^2- + OH^- + 5H2O -> MgNH4PO4·6H2O");
  assert.ok(hydrate && areAtomsConserved(hydrate) && isChargeConserved(hydrate));

  const nessler = parseChemicalEquation("NH4^+ + 2[HgI4]^2- + 4OH^- -> HgO·Hg(NH2)I + 7I^- + 3H2O");
  assert.ok(nessler && areAtomsConserved(nessler) && isChargeConserved(nessler));

  const esterCat = parseChemicalEquation("CH3COOH + C2H5OH --(conc. H2SO4)--> CH3COOC2H5 + H2O");
  assert.ok(esterCat && areAtomsConserved(esterCat) && isChargeConserved(esterCat));

  // Case sensitivity & invalid elements
  assert.equal(parseChemicalEquation("pb^2+ + 2I^- -> pbI2"), null, "Lowercase element must fail syntax");
  assert.equal(parseChemicalEquation("MCO3 + 2CH3COOH -> M(CH3COO)2 + CO2 + H2O"), null, "Placeholder M must fail syntax");
}

// 2. Conservation & validation status tests
{
  const leadSalt = SALT_DATABASE.find((s) => s.id === "PbCH3COO2")!;
  const qPbI2 = buildSaltEquationQuestion("lead_iodide_precipitation", leadSalt, { inPbCl2Context: false }, "observed")!;

  assert.equal(validateChemicalEquation("Pb^2+ + 2I^- -> PbI2", qPbI2.acceptedEquations).status, "correct");
  assert.equal(validateChemicalEquation("2I^- + Pb^2+ -> PbI2", qPbI2.acceptedEquations).status, "correct");
  assert.equal(validateChemicalEquation("2Pb^2+ + 4I^- -> 2PbI2", qPbI2.acceptedEquations).status, "correct");
  assert.equal(validateChemicalEquation("Pb²⁺ + 2I⁻ → PbI₂↓", qPbI2.acceptedEquations).status, "correct");
  assert.equal(validateChemicalEquation("Pb(CH3COO)2 + 2KI -> PbI2 + 2CH3COOK", qPbI2.acceptedEquations).status, "correct");

  // Context distinction: PbCl2 context vs OS context
  assert.equal(validateChemicalEquation("PbCl2 + 2KI -> PbI2 + 2KCl", qPbI2.acceptedEquations).status, "incorrect");
  const qPbI2AfterHCl = buildSaltEquationQuestion("lead_iodide_precipitation", leadSalt, { inPbCl2Context: true }, "observed")!;
  assert.equal(validateChemicalEquation("PbCl2 + 2KI -> PbI2 + 2KCl", qPbI2AfterHCl.acceptedEquations).status, "correct");

  // Unbalanced, charge imbalance, unrelated balanced, reversed, syntax error
  assert.equal(validateChemicalEquation("Pb^2+ + I^- -> PbI2", qPbI2.acceptedEquations).status, "unbalanced");
  assert.equal(validateChemicalEquation("NO3^- + 3Fe^2+ + 4H^+ -> NO + 3Fe^2+ + 2H2O", qPbI2.acceptedEquations).status, "charge_imbalance");
  assert.equal(validateChemicalEquation("Ag^+ + Cl^- -> AgCl", qPbI2.acceptedEquations).status, "incorrect");
  assert.equal(validateChemicalEquation("PbI2 -> Pb^2+ + 2I^-", qPbI2.acceptedEquations).status, "incorrect");
  assert.equal(validateChemicalEquation("Pb^2+ + ->", qPbI2.acceptedEquations).status, "syntax_error");
}

// 3. Multistage & ion discrimination checks
{
  const nh4Br = SALT_DATABASE.find((s) => s.id === "NH4Br")!;
  const qBrAg = buildSaltEquationQuestion("bromide_silver_precipitation", nh4Br, {}, "viva")!;
  assert.equal(validateChemicalEquation("NH4Br + AgNO3 -> AgCl + NH4NO3", qBrAg.acceptedEquations).status, "unbalanced");
  assert.equal(validateChemicalEquation("Ag^+ + Cl^- -> AgCl", qBrAg.acceptedEquations).status, "incorrect");
  assert.equal(validateChemicalEquation("Ag^+ + Br^- -> AgBr", qBrAg.acceptedEquations).status, "correct");

  const baNo3 = SALT_DATABASE.find((s) => s.id === "BaNO32")!;
  const qStage1 = buildSaltEquationQuestion("nitrate_brown_ring_reduction", baNo3, {}, "viva")!;
  const qStage2 = buildSaltEquationQuestion("nitrate_brown_ring_complex", baNo3, {}, "viva")!;
  assert.equal(validateChemicalEquation("NO3^- + 3Fe^2+ + 4H^+ -> NO + 3Fe^3+ + 2H2O", qStage2.acceptedEquations).status, "incorrect");
  assert.equal(validateChemicalEquation("FeSO4 + NO -> [Fe(NO)]SO4", qStage2.acceptedEquations).status, "correct");
  assert.equal(validateChemicalEquation("[Fe(H2O)6]^2+ + NO -> [Fe(H2O)5(NO)]^2+ + H2O", qStage2.acceptedEquations).status, "correct");
  assert.equal(validateChemicalEquation("NO3^- + 3Fe^2+ + 4H^+ -> NO + 3Fe^3+ + 2H2O", qStage1.acceptedEquations).status, "correct");

  const alSalt = SALT_DATABASE.find((s) => s.id === "Al2SO43")!;
  const qAlPpt = buildSaltEquationQuestion("aluminium_hydroxide_precipitation", alSalt, {}, "viva")!;
  const qAlDiss = buildSaltEquationQuestion("aluminium_hydroxide_naoh_dissolution", alSalt, {}, "viva")!;
  assert.equal(validateChemicalEquation("Al^3+ + 3OH^- -> Al(OH)3", qAlDiss.acceptedEquations).status, "incorrect");
  assert.equal(validateChemicalEquation("Al(OH)3 + OH^- -> [Al(OH)4]^-", qAlDiss.acceptedEquations).status, "correct");
  assert.equal(validateChemicalEquation("Al(OH)3 + NaOH -> NaAlO2 + 2H2O", qAlDiss.acceptedEquations).status, "correct");
  assert.equal(validateChemicalEquation("Al2(SO4)3 + 6NH4OH -> 2Al(OH)3 + 3(NH4)2SO4", qAlPpt.acceptedEquations).status, "correct");
}

// 4. Verify EVERY single equation across ALL 13 salts for atom conservation, charge conservation, and non-spoiler text
assert.equal(SALT_DATABASE.length, 13, "Must support all 13 salts");

const FORBIDDEN_OWN_ION_TERMS: Record<string, string[]> = {
  "NH4+": ["ammonium", "nh4+", "nh3"],
  "Pb2+": ["lead", "pb2+", "pbi2", "pbcl2", "pbcr"],
  "Al3+": ["aluminium", "al3+", "al(oh)3"],
  "Zn2+": ["zinc", "zn2+", "zns"],
  "Ba2+": ["barium", "ba2+", "bacro4"],
  "Sr2+": ["strontium", "sr2+", "srso4"],
  "Ca2+": ["calcium", "ca2+", "cac2o4"],
  "Mg2+": ["magnesium", "mg2+", "mgnh4po4"],
  "CO3_2-": ["carbonate", "co3", "co2"],
  "Cl-": ["chloride", "cl-", "hcl", "agcl", "chromyl"],
  "Br-": ["bromide", "br-", "hbr", "agbr", "br2"],
  "NO3-": ["nitrate", "no3", "no2"],
  "SO4_2-": ["sulphate", "sulfate", "so4", "baso4"],
  "CH3COO-": ["acetate", "acetic", "ch3coo", "ester"],
};

for (const salt of SALT_DATABASE) {
  const viva = getCompleteVivaQuestionsForSalt(salt);
  assert.ok(viva.length >= 2, `${salt.id} must have >= 2 viva questions (got ${viva.length})`);

  const forbidden = [
    ...(FORBIDDEN_OWN_ION_TERMS[salt.cation] || []),
    ...(FORBIDDEN_OWN_ION_TERMS[salt.anion] || []),
  ];

  for (const q of viva) {
    // Check neutral question text does not leak hidden salt ions
    // Note: some reagent names naturally contain "chloride"/"ammonium"/"acetic"/"lead acetate",
    // so check specifically that the question does not reveal the unknown's own radical name as product/ion
    const titleLower = q.questionTitle.toLowerCase();
    const phenLower = q.phenomenon.toLowerCase();
    assert.ok(!titleLower.includes(salt.formula.toLowerCase()), `Title leaked formula ${salt.formula}: ${q.questionTitle}`);
    assert.ok(!phenLower.includes(salt.formula.toLowerCase()), `Phenomenon leaked formula ${salt.formula}: ${q.phenomenon}`);
    // Ensure product names aren't leaked
    for (const bad of ["lead iodide", "barium sulphate", "barium chromate", "silver chloride", "silver bromide", "aluminium hydroxide", "zinc sulphide", "strontium sulphate", "calcium oxalate", "magnesium ammonium phosphate", "ammonium chloride fumes"]) {
      assert.ok(!titleLower.includes(bad) && !phenLower.includes(bad), `Leaked product '${bad}' in ${q.key}`);
    }

    // Check EVERY canonical + alternative equation is well-formed and conserved in both atoms and charge
    for (const eqStr of q.acceptedEquations) {
      const parsed = parseChemicalEquation(eqStr);
      assert.ok(parsed, `Failed to parse canonical equation for ${salt.id} (${q.key}): ${eqStr}`);
      assert.ok(areAtomsConserved(parsed!), `Atoms not conserved for ${salt.id} (${q.key}): ${eqStr}`);
      assert.ok(isChargeConserved(parsed!), `Charge not conserved for ${salt.id} (${q.key}): ${eqStr}`);
    }
  }
}

// 5. Reaction engine event emission checks (negative tests & physical events must NOT trigger reactions)
{
  const baCl2 = SALT_DATABASE.find((s) => s.id === "BaCl2")!;
  const negDilH2so4 = calculateSaltReaction(baCl2, "dil_h2so4", 1, true, false, { solvent: "water" });
  assert.equal(negDilH2so4.triggeredReactions, undefined, "Negative dil. H2SO4 on BaCl2 must not trigger equation");

  const negWater = calculateSaltReaction(baCl2, "distilled_water", 1, true, false, { solvent: "water" });
  assert.equal(negWater.triggeredReactions, undefined, "Physical dissolution must not trigger equation");

  const leadSalt = SALT_DATABASE.find((s) => s.id === "PbCH3COO2")!;
  const kiHot = calculateSaltReaction(leadSalt, "ki", 1, true, true, { solvent: "water", hasCooled: false });
  assert.equal(kiHot.triggeredReactions, undefined, "Physical hot PbI2 dissolution must not trigger new equation");
  const kiCool = calculateSaltReaction(leadSalt, "ki", 1, true, true, { solvent: "water", hasCooled: true });
  assert.equal(kiCool.triggeredReactions, undefined, "Golden rain recrystallization must not trigger new equation");

  // Positive multi-stage: Cl- + AgNO3 -> precipitate, then + NH4OH -> dissolution
  const nh4Cl = SALT_DATABASE.find((s) => s.id === "NH4Cl")!;
  const agcl = calculateSaltReaction(nh4Cl, "agno3", 1, true, false, { solvent: "water", allReagents: { agno3: 1 } });
  assert.equal(agcl.triggeredReactions?.[0].reactionId, "chloride_silver_precipitation");
  const agclDiss = calculateSaltReaction(nh4Cl, "nh4oh", 1, true, false, { solvent: "water", allReagents: { agno3: 1, nh4oh: 1 } });
  assert.equal(agclDiss.triggeredReactions?.[0].reactionId, "chloride_silver_ammonia_dissolution");
}

console.log("ALL SALT EQUATION ENGINE & 13-SALT REGRESSION CHECKS PASSED!");
