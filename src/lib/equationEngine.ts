// Deterministic chemical formula parser, conservation checker, and equation validator.
// Pure TypeScript — reusable across Salt Analysis, Redox Titration, Organic Tests, and Biomolecules.

export type EquationValidationStatus =
  | "empty"
  | "correct"
  | "unbalanced"
  | "charge_imbalance"
  | "incorrect"
  | "syntax_error";

export interface EquationValidationResult {
  status: EquationValidationStatus;
  message: string;
}

export interface ParsedSpecies {
  raw: string;
  coefficient: number;
  atomCounts: Record<string, number>;
  charge: number;
  signature: string;
}

export interface ParsedEquation {
  reactants: ParsedSpecies[];
  products: ParsedSpecies[];
  totalReactantAtoms: Record<string, number>;
  totalProductAtoms: Record<string, number>;
  totalReactantCharge: number;
  totalProductCharge: number;
  arrowType: "forward" | "reversible";
}

// Complete IUPAC periodic table (case-sensitive element symbols)
const VALID_ELEMENTS = new Set<string>([
  "H", "He",
  "Li", "Be", "B", "C", "N", "O", "F", "Ne",
  "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar",
  "K", "Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn",
  "Ga", "Ge", "As", "Se", "Br", "Kr",
  "Rb", "Sr", "Y", "Zr", "Nb", "Mo", "Tc", "Ru", "Rh", "Pd", "Ag", "Cd",
  "In", "Sn", "Sb", "Te", "I", "Xe",
  "Cs", "Ba", "La", "Ce", "Pr", "Nd", "Pm", "Sm", "Eu", "Gd", "Tb", "Dy",
  "Ho", "Er", "Tm", "Yb", "Lu",
  "Hf", "Ta", "W", "Re", "Os", "Ir", "Pt", "Au", "Hg", "Tl", "Pb", "Bi",
  "Po", "At", "Rn",
  "Fr", "Ra", "Ac", "Th", "Pa", "U", "Np", "Pu", "Am", "Cm", "Bk", "Cf",
  "Es", "Fm", "Md", "No", "Lr",
  "Rf", "Db", "Sg", "Bh", "Hs", "Mt", "Ds", "Rg", "Cn", "Nh", "Fl", "Mc",
  "Lv", "Ts", "Og",
]);

const SUBSCRIPT_MAP: Record<string, string> = {
  "₀": "0",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
  "₅": "5",
  "₆": "6",
  "₇": "7",
  "₈": "8",
  "₉": "9",
};

const SUPERSCRIPT_DIGIT_MAP: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
};

/**
 * Converts Unicode sub/superscripts and caret charges into unambiguous internal notation
 * while strictly preserving element symbol casing.
 */
function normalizeNotation(input: string): string {
  let out = "";
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    // Unicode subscript digits -> normal digits
    if (SUBSCRIPT_MAP[ch] !== undefined) {
      out += SUBSCRIPT_MAP[ch];
      i++;
      continue;
    }

    // Unicode superscript run (digits followed by ⁺ or ⁻, or standalone ⁺/⁻)
    if (SUPERSCRIPT_DIGIT_MAP[ch] !== undefined || ch === "⁺" || ch === "⁻") {
      let supDigits = "";
      let sign = "";
      while (i < input.length) {
        const c = input[i];
        if (SUPERSCRIPT_DIGIT_MAP[c] !== undefined) {
          supDigits += SUPERSCRIPT_DIGIT_MAP[c];
          i++;
        } else if (c === "⁺") {
          sign = "+";
          i++;
          break;
        } else if (c === "⁻") {
          sign = "-";
          i++;
          break;
        } else {
          break;
        }
      }
      if (!sign) return "__SYNTAX_ERR__";
      const mag = supDigits ? parseInt(supDigits, 10) : 1;
      out += `@{${sign}${mag}}`;
      continue;
    }

    // Caret charge notation: ^2+, ^+, ^3+, ^2-, ^-, ^+2, ^-2
    if (ch === "^") {
      i++;
      // Optional curly braces ^{2+}
      const hasBraces = input[i] === "{";
      if (hasBraces) i++;
      let buf = "";
      while (i < input.length) {
        const c = input[i];
        if (hasBraces && c === "}") {
          i++;
          break;
        }
        if (/[\d+-]/.test(c)) {
          buf += c;
          i++;
          if (c === "+" || c === "-") {
            // If sign came after digits (e.g. ^2+), charge token ends
            if (buf.length > 1 || (i < input.length && !/\d/.test(input[i]))) {
              break;
            }
          }
        } else {
          break;
        }
      }
      const mTrailing = buf.match(/^(\d*)([+-])$/);
      const mLeading = buf.match(/^([+-])(\d*)$/);
      if (mTrailing) {
        const mag = mTrailing[1] ? parseInt(mTrailing[1], 10) : 1;
        out += `@{${mTrailing[2]}${mag}}`;
      } else if (mLeading) {
        const mag = mLeading[2] ? parseInt(mLeading[2], 10) : 1;
        out += `@{${mLeading[1]}${mag}}`;
      } else {
        return "__SYNTAX_ERR__";
      }
      continue;
    }

    // Precipitate/gas arrows & state annotations stripped safely
    if (ch === "↓" || ch === "↑") {
      i++;
      continue;
    }

    out += ch;
    i++;
  }

  // Strip optional phase/state markers like (aq), (s), (l), (g), (dil), (conc)
  out = out.replace(/\(\s*(aq|s|l|g|dil\.?|conc\.?)\s*\)/gi, "");

  return out;
}

/**
 * Extracts arrow and optional catalyst annotations over/around the reaction arrow.
 */
function splitEquationSides(normalized: string): {
  lhs: string;
  rhs: string;
  arrowType: "forward" | "reversible";
} | null {
  // Match arrow variants including optional catalyst brackets e.g. --(conc. H2SO4)--> or --[conc. H2SO4]-->
  const arrowPatterns = [
    /<=>|<->|⇌|⇄/,
    /--\s*(?:\([^)]+\)|\[[^\]]+\])\s*-->/,
    /-\s*(?:\([^)]+\)|\[[^\]]+\])\s*->/,
    /-->|->|→|=/,
  ];

  // Try reversible first, then annotated arrows, then standard arrows
  let matchIndex = -1;
  let matchLen = 0;
  let arrowType: "forward" | "reversible" = "forward";

  for (let pIdx = 0; pIdx < arrowPatterns.length; pIdx++) {
    const re = arrowPatterns[pIdx];
    const m = normalized.match(re);
    if (m && m.index !== undefined) {
      matchIndex = m.index;
      matchLen = m[0].length;
      arrowType = pIdx === 0 ? "reversible" : "forward";
      break;
    }
  }

  if (matchIndex === -1) return null;

  const lhs = normalized.slice(0, matchIndex).trim();
  const rhsRaw = normalized.slice(matchIndex + matchLen).trim();

  // Strip optional post-arrow catalyst notes like `(conc. H2SO4)` or `[H2SO4]` or `Δ` / `heat`
  const rhs = rhsRaw
    .replace(/^(?:\(\s*(?:conc\.?\s*)?H2SO4\s*\)|\[\s*(?:conc\.?\s*)?H2SO4\s*\]|Δ|heat)\s*/i, "")
    .replace(/\s*(?:Δ|heat)$/i, "")
    .trim();

  // Ensure no extra reaction arrows remain on either side
  if (/(?:<=>|<->|⇌|⇄|-->|->|→|=)/.test(lhs) || /(?:<=>|<->|⇌|⇄|-->|->|→|=)/.test(rhs)) {
    return null;
  }

  if (!lhs || !rhs) return null;
  return { lhs, rhs, arrowType };
}

/**
 * Splits a single side (e.g. "Pb@{+2} + 2I@{-1}" or "2H++CO3@{-2}") into individual species tokens.
 */
function splitSideIntoSpecies(side: string): string[] | null {
  const s = side.trim();
  if (!s) return null;

  const tokens: string[] = [];
  let current = "";
  let i = 0;

  while (i < s.length) {
    const ch = s[i];

    // Inside @{...} charge block — consume verbatim
    if (ch === "@" && s[i + 1] === "{") {
      const end = s.indexOf("}", i + 2);
      if (end === -1) return null;
      current += s.slice(i, end + 1);
      i = end + 1;
      continue;
    }

    if (ch === "+") {
      const prevNonSpace = current.trimEnd();
      const after = s.slice(i + 1);
      const afterTrimmed = after.trimStart();

      // Determine whether '+' is an ionic charge on the preceding formula or a species separator:
      // 1. If previous ends with a charge token `}` or `-`, '+' MUST be a separator.
      // 2. If there is whitespace before '+' AND current already has content -> separator (unless someone wrote `Pb +`, wait: `A + B` always has B after `+`!).
      // 3. If '+' is immediately followed by '+' (e.g. `H++Cl-`) -> first '+' is charge on H, second is separator.
      // 4. If no whitespace before '+' and nothing after -> charge `+1` on preceding species.
      // 5. If whitespace before '+' and nothing after -> syntax error (trailing '+').
      const hasSpaceBefore = current.length > 0 && /\s$/.test(current);
      const endsWithChargeToken = prevNonSpace.endsWith("}") || prevNonSpace.endsWith("-");

      if (prevNonSpace.length === 0) {
        return null; // leading '+'
      }

      if (endsWithChargeToken) {
        // Separator
        if (!afterTrimmed) return null;
        tokens.push(prevNonSpace);
        current = "";
        i++;
        continue;
      }

      if (hasSpaceBefore) {
        // Separator
        if (!afterTrimmed) return null;
        tokens.push(prevNonSpace);
        current = "";
        i++;
        continue;
      }

      // No space before '+': could be `H+ + Cl-` or `H++Cl-` or `H+` at end of side
      if (after.length === 0) {
        // End of side: '+' is charge +1
        current += "+";
        i++;
        continue;
      }

      if (/^\s/.test(after) || after[0] === "+") {
        // '+' belongs to current species as charge +1 (e.g. `H+ + Cl-` or `H++Cl-`)
        current += "+";
        i++;
        continue;
      }

      // Otherwise e.g. `H+Cl-` without spaces -> treat '+' as separator? Wait: could be ambiguous,
      // actually in chemistry `H+Cl-` without spaces is invalid/ambiguous unless `+` was charge,
      // wait: in `H2O+CO2`, `+` is separator!
      if (/[A-Z0-9\[(]/.test(after[0])) {
        tokens.push(prevNonSpace);
        current = "";
        i++;
        continue;
      }

      return null;
    }

    if (/\s/.test(ch)) {
      // Collapse whitespace inside token or treat as boundary?
      // Keep single space only if needed to detect `hasSpaceBefore` for next '+'
      if (current.length > 0 && !/\s$/.test(current)) {
        current += " ";
      }
      i++;
      continue;
    }

    current += ch;
    i++;
  }

  const tail = current.trim();
  if (!tail) return null;
  tokens.push(tail);

  // Reject any token containing internal spaces (e.g. "Na Cl")
  for (const tok of tokens) {
    if (/\s/.test(tok)) return null;
  }

  return tokens;
}

/**
 * Recursively parses a neutral chemical formula (without leading stoichiometric coeff or trailing charge).
 */
function parseNeutralFormulaPart(formula: string): Record<string, number> | null {
  if (!formula) return null;

  // Handle hydrate / adduct dot notation (`·`, `*`, or `.`)
  const parts = formula.split(/[·*.]/);
  if (parts.length > 1) {
    const combined: Record<string, number> = {};
    for (const part of parts) {
      if (!part) return null;
      const mCoeff = part.match(/^(\d+)(.+)$/);
      const mult = mCoeff ? parseInt(mCoeff[1], 10) : 1;
      const body = mCoeff ? mCoeff[2] : part;
      if (mult <= 0) return null;
      const sub = parseNeutralFormulaPart(body);
      if (!sub) return null;
      for (const [el, cnt] of Object.entries(sub)) {
        combined[el] = (combined[el] || 0) + cnt * mult;
      }
    }
    return combined;
  }

  let idx = 0;

  function parseGroup(closingChar: string | null): Record<string, number> | null {
    const counts: Record<string, number> = {};
    let parsedAny = false;

    while (idx < formula.length) {
      const ch = formula[idx];

      if (closingChar && ch === closingChar) {
        idx++;
        return parsedAny ? counts : null;
      }

      if (ch === "(" || ch === "[") {
        const expectedClose = ch === "(" ? ")" : "]";
        idx++;
        const inner = parseGroup(expectedClose);
        if (!inner) return null;
        const mult = readNumber();
        if (mult === 0) return null;
        for (const [el, cnt] of Object.entries(inner)) {
          counts[el] = (counts[el] || 0) + cnt * mult;
        }
        parsedAny = true;
        continue;
      }

      if (ch === ")" || ch === "]") {
        return null; // mismatched closer
      }

      // Element symbol: uppercase followed by optional lowercase
      if (/[A-Z]/.test(ch)) {
        let sym = ch;
        idx++;
        if (idx < formula.length && /[a-z]/.test(formula[idx])) {
          sym += formula[idx];
          idx++;
        }
        if (!VALID_ELEMENTS.has(sym)) {
          // Try 1-letter symbol if 2-letter isn't valid (Wait: if student wrote `ca` lowercase or `M`, fail!)
          return null;
        }
        const cnt = readNumber();
        if (cnt === 0) return null;
        counts[sym] = (counts[sym] || 0) + cnt;
        parsedAny = true;
        continue;
      }

      return null; // unexpected char (e.g. lowercase start, stray digit)
    }

    if (closingChar !== null) return null; // unclosed group
    return parsedAny ? counts : null;
  }

  function readNumber(): number {
    let digits = "";
    while (idx < formula.length && /\d/.test(formula[idx])) {
      digits += formula[idx];
      idx++;
    }
    if (!digits) return 1;
    return parseInt(digits, 10);
  }

  return parseGroup(null);
}

/**
 * Parses a single species token (coefficient + formula + charge).
 */
export function parseSpeciesToken(rawToken: string): ParsedSpecies | null {
  const token = rawToken.trim();
  if (!token) return null;

  // 1. Extract leading stoichiometric coefficient
  let coefficient = 1;
  let rest = token;
  const coeffMatch = token.match(/^(\d+)(.+)$/);
  if (coeffMatch) {
    coefficient = parseInt(coeffMatch[1], 10);
    rest = coeffMatch[2];
    if (!Number.isFinite(coefficient) || coefficient <= 0) return null;
  }

  // 2. Extract charge suffix
  let charge = 0;
  let formulaBody = rest;

  const explicitChargeMatch = rest.match(/^(.*)@\{([+-]\d+)\}$/);
  if (explicitChargeMatch) {
    formulaBody = explicitChargeMatch[1];
    charge = parseInt(explicitChargeMatch[2], 10);
  } else if (rest.endsWith("+") || rest.endsWith("-")) {
    const signChar = rest[rest.length - 1];
    const sign = signChar === "+" ? 1 : -1;
    const withoutSign = rest.slice(0, -1);

    // Check bracketed complex like [Fe(CN)6]4- or [Ag(NH3)2]+
    const bracketChargeMatch = withoutSign.match(/^(.*\])(\d+)$/);
    // Check single monoatomic ion like Pb2+, Fe3+, Al3+, S2- (1 element + single digit 2..7 + sign)
    const monoChargeMatch = withoutSign.match(/^([A-Z][a-z]?)([2-7])$/);

    if (bracketChargeMatch) {
      formulaBody = bracketChargeMatch[1];
      charge = sign * parseInt(bracketChargeMatch[2], 10);
    } else if (monoChargeMatch && VALID_ELEMENTS.has(monoChargeMatch[1])) {
      formulaBody = monoChargeMatch[1];
      charge = sign * parseInt(monoChargeMatch[2], 10);
    } else {
      formulaBody = withoutSign;
      charge = sign;
    }
  }

  // Reject lingering charge/caret markers in formula body
  if (!formulaBody || /[@{}]/.test(formulaBody)) return null;

  const atomCounts = parseNeutralFormulaPart(formulaBody);
  if (!atomCounts) return null;

  // Build canonical species signature from sorted atomCounts + charge
  const atomParts = Object.keys(atomCounts)
    .sort()
    .map((el) => `${el}:${atomCounts[el]}`)
    .join(",");
  const signature = `${atomParts}|q:${charge}`;

  return {
    raw: rawToken,
    coefficient,
    atomCounts,
    charge,
    signature,
  };
}

function sumSide(speciesList: ParsedSpecies[]): {
  atoms: Record<string, number>;
  charge: number;
} {
  const atoms: Record<string, number> = {};
  let charge = 0;

  for (const sp of speciesList) {
    charge += sp.charge * sp.coefficient;
    for (const [el, cnt] of Object.entries(sp.atomCounts)) {
      atoms[el] = (atoms[el] || 0) + cnt * sp.coefficient;
    }
  }

  return { atoms, charge };
}

export function parseChemicalEquation(rawInput: string): ParsedEquation | null {
  const normalized = normalizeNotation(rawInput);
  if (!normalized || normalized.includes("__SYNTAX_ERR__")) return null;

  const split = splitEquationSides(normalized);
  if (!split) return null;

  const lhsTokens = splitSideIntoSpecies(split.lhs);
  const rhsTokens = splitSideIntoSpecies(split.rhs);
  if (!lhsTokens || !rhsTokens) return null;

  const reactants: ParsedSpecies[] = [];
  for (const tok of lhsTokens) {
    const parsed = parseSpeciesToken(tok);
    if (!parsed) return null;
    reactants.push(parsed);
  }

  const products: ParsedSpecies[] = [];
  for (const tok of rhsTokens) {
    const parsed = parseSpeciesToken(tok);
    if (!parsed) return null;
    products.push(parsed);
  }

  const lhsSum = sumSide(reactants);
  const rhsSum = sumSide(products);

  return {
    reactants,
    products,
    totalReactantAtoms: lhsSum.atoms,
    totalProductAtoms: rhsSum.atoms,
    totalReactantCharge: lhsSum.charge,
    totalProductCharge: rhsSum.charge,
    arrowType: split.arrowType,
  };
}

export function areAtomsConserved(eq: ParsedEquation): boolean {
  const allElements = new Set([
    ...Object.keys(eq.totalReactantAtoms),
    ...Object.keys(eq.totalProductAtoms),
  ]);
  for (const el of allElements) {
    if ((eq.totalReactantAtoms[el] || 0) !== (eq.totalProductAtoms[el] || 0)) {
      return false;
    }
  }
  return true;
}

export function isChargeConserved(eq: ParsedEquation): boolean {
  return eq.totalReactantCharge === eq.totalProductCharge;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Collapses duplicate species on the same side (e.g. `H+ + H+` -> `2H+`),
 * divides all coefficients across both sides by the overall GCD,
 * and returns sorted canonical side representations.
 */
function canonicalizeEquationSides(eq: ParsedEquation): {
  lhsKey: string;
  rhsKey: string;
} {
  const combineSide = (list: ParsedSpecies[]) => {
    const map: Record<string, number> = {};
    for (const sp of list) {
      map[sp.signature] = (map[sp.signature] || 0) + sp.coefficient;
    }
    return map;
  };

  const lhsMap = combineSide(eq.reactants);
  const rhsMap = combineSide(eq.products);

  const allCoeffs = [...Object.values(lhsMap), ...Object.values(rhsMap)];
  const overallGcd = allCoeffs.reduce((acc, c) => gcd(acc, c), allCoeffs[0] || 1);

  const formatMap = (map: Record<string, number>) =>
    Object.keys(map)
      .sort()
      .map((sig) => `${map[sig] / overallGcd}*(${sig})`)
      .join("+");

  return {
    lhsKey: formatMap(lhsMap),
    rhsKey: formatMap(rhsMap),
  };
}

export function equationsAreChemicallyEquivalent(
  studentEq: ParsedEquation,
  canonicalEq: ParsedEquation
): boolean {
  const s = canonicalizeEquationSides(studentEq);
  const c = canonicalizeEquationSides(canonicalEq);
  return s.lhsKey === c.lhsKey && s.rhsKey === c.rhsKey;
}

/**
 * Validates a student equation against a list of accepted balanced equation strings
 * for a specific selected reaction.
 */
export function validateChemicalEquation(
  rawInput: string,
  acceptedEquations: string[]
): EquationValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      status: "empty",
      message: "",
    };
  }

  const parsedStudent = parseChemicalEquation(trimmed);
  if (!parsedStudent) {
    return {
      status: "syntax_error",
      message: "Unable to read this equation. Please check the notation.",
    };
  }

  if (!areAtomsConserved(parsedStudent)) {
    return {
      status: "unbalanced",
      message: "The equation is not balanced.",
    };
  }

  if (!isChargeConserved(parsedStudent)) {
    return {
      status: "charge_imbalance",
      message: "The charges are not balanced.",
    };
  }

  for (const acceptedStr of acceptedEquations) {
    const parsedAccepted = parseChemicalEquation(acceptedStr);
    if (!parsedAccepted) continue;
    if (equationsAreChemicallyEquivalent(parsedStudent, parsedAccepted)) {
      return {
        status: "correct",
        message: "Correct equation.",
      };
    }
  }

  return {
    status: "incorrect",
    message: "Incorrect equation. You may try again.",
  };
}
