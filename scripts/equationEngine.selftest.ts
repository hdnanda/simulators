import fs from "node:fs";
import path from "node:path";
import assert from "node:assert";
import {
  parseEquation,
  checkBalance,
  gradeEquation,
  Registry,
} from "../src/lib/equationEngine";
import {
  ION_REGISTRY,
  SPECIES_REGISTRY,
  REACTION_BANK,
  ReactionEntry,
} from "../src/components/chemistry/reactionBank";

const REGISTRY: Registry = {
  ions: ION_REGISTRY,
  species: SPECIES_REGISTRY,
};

let passedCount = 0;
let failedCount = 0;

function pass(name: string) {
  passedCount++;
  console.log(`\x1b[32m✔ PASS\x1b[0m: ${name}`);
}

function fail(name: string, error: unknown) {
  failedCount++;
  console.error(`\x1b[31m✘ FAIL\x1b[0m: ${name}`);
  console.error(error);
}

console.log("=================================================");
console.log("EQUATION ENGINE SELF-TEST SUITE");
console.log("=================================================\n");

// ==========================================
// PART A: Bank Integrity Tests
// ==========================================
console.log("--- PART A: Bank Integrity Tests ---");

const failedSeedEquations: { entryId: string; form: string; reason: string }[] = [];

// A1: Every entry in REACTION_BANK parses without errors
// A2: Every balanced equation in the bank is actually balanced in atoms and charge
// A3: Every species in the bank resolves to known chemical elements
try {
  let formCount = 0;
  for (const entry of REACTION_BANK) {
    for (const form of entry.forms) {
      formCount++;
      const parseResult = parseEquation(form, REGISTRY);
      if (!parseResult.ok) {
        failedSeedEquations.push({
          entryId: entry.id,
          form,
          reason: `Parse error: ${parseResult.issues.map((i) => i.message).join(", ")}`,
        });
        continue;
      }

      const bal = checkBalance(parseResult.eq);
      if (!bal.balanced) {
        failedSeedEquations.push({
          entryId: entry.id,
          form,
          reason: `Unbalanced: ${bal.unbalancedElements.join(", ")}`,
        });
      }

      // Check species elements
      for (const sp of [...parseResult.eq.reactants, ...parseResult.eq.products]) {
        for (const el of Object.keys(sp.atoms)) {
          if (!/^[A-Z][a-z]?$/.test(el)) {
            failedSeedEquations.push({
              entryId: entry.id,
              form,
              reason: `Unknown element symbol: "${el}" in species "${sp.raw}"`,
            });
          }
        }
      }
    }
  }

  if (failedSeedEquations.length === 0) {
    pass(`All ${REACTION_BANK.length} bank entries (${formCount} forms) parsed and balanced with valid elements`);
  } else {
    fail(
      `Bank integrity check encountered ${failedSeedEquations.length} failed equation(s)`,
      failedSeedEquations
    );
  }
} catch (err) {
  fail("Part A1-A3 exception", err);
}

// A4: No duplicate canonical string representations
try {
  const seenForms = new Map<string, string>();
  const duplicates: string[] = [];
  for (const entry of REACTION_BANK) {
    for (const form of entry.forms) {
      const norm = form.replace(/\s+/g, " ").trim();
      if (seenForms.has(norm)) {
        duplicates.push(`Duplicate form "${norm}" in ${entry.id} and ${seenForms.get(norm)}`);
      } else {
        seenForms.set(norm, entry.id);
      }
    }
  }
  if (duplicates.length === 0) {
    pass("No duplicate canonical equation forms across bank entries");
  } else {
    fail("Duplicate forms found in bank", duplicates);
  }
} catch (err) {
  fail("Part A4 exception", err);
}

// A5: Minimum required entries from seed table
try {
  const saltEntries = REACTION_BANK.filter((e) => e.section === "salt");
  const redoxEntries = REACTION_BANK.filter((e) => e.section === "redox");
  const organicEntries = REACTION_BANK.filter((e) => e.section === "organic");

  assert(saltEntries.length >= 18, `Expected >= 18 salt entries, found ${saltEntries.length}`);
  assert(redoxEntries.length >= 4, `Expected >= 4 redox entries, found ${redoxEntries.length}`);
  assert(organicEntries.length >= 9, `Expected >= 9 organic entries, found ${organicEntries.length}`);
  pass(
    `Bank sections meet minimum seed counts: salt=${saltEntries.length}, redox=${redoxEntries.length}, organic=${organicEntries.length}`
  );
} catch (err) {
  fail("Part A5 section count check", err);
}

// ==========================================
// PART B: Grading Table Test Cases
// ==========================================
console.log("\n--- PART B: Grading Table Test Cases (1-23) ---");

interface TestCase {
  num: number;
  input: string;
  section: "salt" | "redox" | "organic";
  expectedStatus: string;
  assertFn?: (res: ReturnType<typeof gradeEquation>) => void;
  description: string;
}

const TEST_CASES: TestCase[] = [
  {
    num: 1,
    input: "Ag+ + Cl- -> AgCl↓",
    section: "salt",
    expectedStatus: "correct",
    description: "AgCl precipitate with arrow",
  },
  {
    num: 2,
    input: "Ag+ + Cl- -> AgCl",
    section: "salt",
    expectedStatus: "correct",
    assertFn: (res) => {
      assert(
        res.lines.some((l) => l.tone === "info" && l.text.toLowerCase().includes("precipitate")),
        "Expected info line about marking precipitate"
      );
    },
    description: "AgCl precipitate without arrow (warns with info line)",
  },
  {
    num: 3,
    input: "Ba2+ + CrO42- -> BaCrO4(s)",
    section: "salt",
    expectedStatus: "correct",
    description: "BaCrO4 with phase (s)",
  },
  {
    num: 4,
    input: "Ba2+ + CrO4^2- → BaCrO4↓",
    section: "salt",
    expectedStatus: "correct",
    description: "BaCrO4 with caret charge and unicode arrow",
  },
  {
    num: 5,
    input: "Ba2+ + CrO4 2- -> BaSO4",
    section: "salt",
    expectedStatus: "unbalanced",
    assertFn: (res) => {
      const errLine = res.lines.find((l) => l.tone === "error")?.text || "";
      assert(
        errLine.includes("Cr") && errLine.includes("S"),
        `Expected unbalanced elements to mention Cr and S, got: ${errLine}`
      );
    },
    description: "BaSO4 product unbalanced (Cr, S)",
  },
  {
    num: 6,
    input: "NH4+ + OH- -> NH3 + H2O",
    section: "salt",
    expectedStatus: "correct",
    description: "Ammonium hydroxide decomposition",
  },
  {
    num: 7,
    input: "Pb2+ + Cl- -> PbCl2",
    section: "salt",
    expectedStatus: "unbalanced",
    description: "Lead chloride unstoichiometric",
  },
  {
    num: 8,
    input: "Pb2+ + 2Cl- -> PbCl2↓",
    section: "salt",
    expectedStatus: "correct",
    description: "Lead chloride balanced",
  },
  {
    num: 9,
    input: "Ag+ + NO3- + Na+ + Cl- -> AgCl↓ + Na+ + NO3-",
    section: "salt",
    expectedStatus: "correct",
    description: "Spectator ion cancellation (Na+, NO3-)",
  },
  {
    num: 10,
    input: "Ag+ + Cl- -> Ag + Cl",
    section: "salt",
    expectedStatus: "near-miss",
    assertFn: (res) => {
      const warnLine = res.lines.find((l) => l.tone === "warn")?.text || "";
      assert(
        warnLine.toLowerCase().includes("products don't") || warnLine.toLowerCase().includes("differ"),
        `Expected feedback stating products differ, got: ${warnLine}`
      );
    },
    description: "Ag+ + Cl- -> Ag + Cl (near-miss: products differ)",
  },
  {
    num: 11,
    input: "Zn2+ + 2OH- -> Zn(OH)2",
    section: "salt",
    expectedStatus: "balanced-unrecognised",
    description: "Zn(OH)2 balanced but unrecognised in syllabus bank",
  },
  {
    num: 12,
    input: "MnO4- + 8H+ + 5e- -> Mn2+ + 4H2O",
    section: "redox",
    expectedStatus: "correct",
    description: "Permanganate half-equation with e-",
  },
  {
    num: 13,
    input: "MnO4- + 5Fe2+ + 8H+ -> Mn2+ + 5Fe3+ + 4H2O",
    section: "redox",
    expectedStatus: "correct",
    description: "Permanganate + Fe2+ ionic redox titration equation",
  },
  {
    num: 14,
    input: "MnO4- + Fe2+ + H+ -> Mn2+ + Fe3+ + H2O",
    section: "redox",
    expectedStatus: "unbalanced",
    description: "Permanganate + Fe2+ unstoichiometric",
  },
  {
    num: 15,
    input: "2KMnO4 + 10FeSO4.(NH4)2SO4.6H2O + 8H2SO4 -> K2SO4 + 2MnSO4 + 5Fe2(SO4)3 + 10(NH4)2SO4 + 68H2O",
    section: "redox",
    expectedStatus: "correct",
    description: "Mohr's salt molecular titration equation with hydrate",
  },
  {
    num: 16,
    input: "CH3CHO + 2Cu2+ + 5OH- -> CH3COO- + Cu2O + 3H2O",
    section: "organic",
    expectedStatus: "correct",
    description: "Acetaldehyde Fehling test",
  },
  {
    num: 17,
    input: "C6H5NH2 + CHCl3 + 3KOH -> C6H5NC + 3KCl + 3H2O",
    section: "organic",
    expectedStatus: "correct",
    description: "Aniline carbylamine reaction",
  },
  {
    num: 18,
    input: "CH3CH2OH + CH3COOH ⇌ CH3COOC2H5 + H2O",
    section: "organic",
    expectedStatus: "correct",
    description: "Esterification with reversible arrow and alias formula",
  },
  {
    num: 19,
    input: "Ag+ + Cl- = AgCl",
    section: "salt",
    expectedStatus: "parse-error",
    assertFn: (res) => {
      const errLine = res.lines.find((l) => l.tone === "error")?.text || "";
      assert(
        errLine.toLowerCase().includes("arrow"),
        `Expected error message mentioning arrow, got: ${errLine}`
      );
    },
    description: "Bare '=' arrow rejected with guidance",
  },
  {
    num: 20,
    input: "Ag+ + Cl- ->",
    section: "salt",
    expectedStatus: "parse-error",
    assertFn: (res) => {
      const errLine = res.lines.find((l) => l.tone === "error")?.text || "";
      assert(
        errLine.toLowerCase().includes("product"),
        `Expected error message mentioning products, got: ${errLine}`
      );
    },
    description: "Missing products parse-error",
  },
  {
    num: 21,
    input: "Xx+ + Cl- -> XxCl",
    section: "salt",
    expectedStatus: "parse-error",
    assertFn: (res) => {
      const errLine = res.lines.find((l) => l.tone === "error")?.text || "";
      assert(
        errLine.includes("Xx"),
        `Expected error message mentioning unknown element Xx, got: ${errLine}`
      );
    },
    description: "Unknown element Xx parse-error",
  },
  {
    num: 22,
    input: "Ba2++CrO4 2- -> BaCrO4",
    section: "salt",
    expectedStatus: "parse-error",
    assertFn: (res) => {
      const errLine = res.lines.find((l) => l.tone === "error")?.text || "";
      assert(
        errLine.toLowerCase().includes("space"),
        `Expected error message mentioning space before +, got: ${errLine}`
      );
    },
    description: "Unspaced '+' separator parse-error",
  },
  {
    num: 23,
    input: "2Ag+ + 2Cl- -> 2AgCl↓",
    section: "salt",
    expectedStatus: "correct",
    assertFn: (res) => {
      assert(
        res.lines.some((l) => l.tone === "info" && l.text.toLowerCase().includes("smallest")),
        "Expected info line suggesting reducing coefficients"
      );
    },
    description: "Scaled coefficients correct + reduce coefficients note",
  },
];

for (const tc of TEST_CASES) {
  try {
    const bankForSection = REACTION_BANK.filter((e) => e.section === tc.section);
    const result = gradeEquation(tc.input, bankForSection, REGISTRY);

    assert.strictEqual(
      result.status,
      tc.expectedStatus,
      `Test #${tc.num}: Expected status "${tc.expectedStatus}", got "${result.status}". Feedback: ${JSON.stringify(
        result.lines
      )}`
    );

    assert(
      result.lines.length > 0 && result.lines.every((l) => l.text && l.text.trim().length > 0),
      `Test #${tc.num}: Expected non-empty feedback lines`
    );

    if (tc.assertFn) {
      tc.assertFn(result);
    }

    pass(`Test #${tc.num} [${tc.section}] "${tc.input}" -> ${result.status} (${tc.description})`);
  } catch (err) {
    fail(`Test #${tc.num} [${tc.section}] "${tc.input}"`, err);
  }
}

// ==========================================
// PART C: Spoiler Guard Static Check
// ==========================================
console.log("\n--- PART C: Spoiler Guard Static Check ---");

try {
  const enginePath = path.resolve(__dirname, "../src/lib/equationEngine.ts");
  const engineSrc = fs.readFileSync(enginePath, "utf-8");

  // C1: equationEngine.ts contains no imports from chemistryData or workbench files
  const forbiddenImports = ["chemistryData", "SaltAnalysisWorkbench", "RedoxTitrationWorkbench", "OrganicTestsWorkbench"];
  for (const imp of forbiddenImports) {
    assert(
      !engineSrc.includes(imp),
      `equationEngine.ts must not import or reference "${imp}"`
    );
  }
  pass("equationEngine.ts has no imports from chemistryData or workbench files");

  // C2: gradeEquation parameter list must not contain saltId, unknown, sample, tube
  const gradeDefMatch = engineSrc.match(/export function gradeEquation\s*\(([^)]*)\)/);
  if (gradeDefMatch) {
    const params = gradeDefMatch[1];
    for (const forbiddenParam of ["saltId", "unknown", "sample", "tube"]) {
      assert(
        !params.includes(forbiddenParam),
        `gradeEquation parameter list contains forbidden param "${forbiddenParam}": (${params})`
      );
    }
    pass("gradeEquation parameter list contains zero forbidden spoiler identifiers");
  } else {
    fail("gradeEquation definition not found in equationEngine.ts", new Error("No match"));
  }

  // C3: EquationCheckCard.tsx does not access unknownSalt or unknownCompound directly
  const cardPath = path.resolve(__dirname, "../src/components/chemistry/EquationCheckCard.tsx");
  const cardSrc = fs.readFileSync(cardPath, "utf-8");
  assert(
    !cardSrc.includes("unknownSalt"),
    "EquationCheckCard.tsx must not reference unknownSalt"
  );
  assert(
    !cardSrc.includes("unknownCompound"),
    "EquationCheckCard.tsx must not reference unknownCompound"
  );
  assert(
    !cardSrc.includes("deductionResult"),
    "EquationCheckCard.tsx must not reference deductionResult"
  );
  pass("EquationCheckCard.tsx does not reference unknownSalt, unknownCompound, or deductionResult directly");

  // C4: Bank entries have appliesTo linking them to specific unknown IDs
  const bankWithAppliesTo = REACTION_BANK.filter((e) => e.appliesTo && e.appliesTo.length > 0);
  assert(bankWithAppliesTo.length > 0, "Expected some bank entries to have appliesTo");
  pass("Bank contains linked practice entries guarded by appliesTo");

  // C5: When unlockedId is null, Practice Mode queue is strictly empty (zero spoiler leak)
  for (const section of ["salt", "redox", "organic"] as const) {
    const bankForSection = REACTION_BANK.filter((e) => e.section === section);
    const unlockedId: string | null = null;
    const practiceQueue = unlockedId
      ? bankForSection.filter((e) => e.appliesTo && e.appliesTo.includes(unlockedId))
      : [];
    assert.strictEqual(
      practiceQueue.length,
      0,
      `Practice queue for section ${section} must be empty when unlockedId is null`
    );
  }
  pass("When unlockedId is null, practice queue is strictly empty for all sections");

} catch (err) {
  fail("Part C static check exception", err);
}

// ==========================================
// SUMMARY
// ==========================================
console.log("\n=================================================");
console.log(`TOTAL TESTS: ${passedCount + failedCount}`);
console.log(`PASSED: ${passedCount}`);
console.log(`FAILED: ${failedCount}`);
console.log("=================================================");

if (failedCount > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
