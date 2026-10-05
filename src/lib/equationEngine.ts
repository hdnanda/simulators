/**
 * Chemical Equation Parsing, Balancing, and Grading Engine
 * Pure TypeScript (no DOM, no React, no imports from chemistry components)
 */

export type Phase = 's' | 'l' | 'g' | 'aq' | null;

export interface Species {
  raw: string;                       // exactly what the student typed for this species
  coeff: number;                     // positive integer, default 1
  formula: string;                   // normalised formula without charge/phase
  charge: number;                    // integer
  phase: Phase;
  atoms: Record<string, number>;     // element -> count (electron 'e-' has {} and charge -1)
  key: string;                       // identity key
}

export interface ParsedEquation {
  reactants: Species[];
  products: Species[];
  reversible: boolean;
}

export type ParseIssue = { message: string };

export type ParseResult =
  | { ok: true; eq: ParsedEquation }
  | { ok: false; issues: ParseIssue[] };

export interface BalanceReport {
  balanced: boolean;
  atomsBalanced: boolean;
  chargeBalanced: boolean;
  unbalancedElements: string[];      // symbols only, NO counts, NO coefficients
}

export type GradeStatus =
  | 'correct'               // balanced + matches a bank reaction
  | 'balanced-unrecognised' // balanced, not in the bank
  | 'near-miss'             // balanced but differs from a similar bank reaction
  | 'unbalanced'
  | 'parse-error';

export interface FeedbackLine {
  tone: 'success' | 'info' | 'warn' | 'error';
  text: string;
}

export interface GradeResult {
  status: GradeStatus;
  lines: FeedbackLine[];
  parsed?: ParsedEquation;           // so the UI can echo "As I read it"
  matchedEntryId?: string;
  nearEntryId?: string;
}

export interface IonRegistryEntry {
  formula: string;
  charge: number;
}

export interface SpeciesRegistryEntry {
  display: string;
  aliases: string[];
}

export interface Registry {
  ions: Record<string, IonRegistryEntry>;
  species: Record<string, SpeciesRegistryEntry>;
}

export interface ReactionEntry {
  id: string;
  section: 'salt' | 'redox' | 'organic';
  title: string;
  forms: string[];
  conditions?: string;
  hint: string;
  appliesTo?: string[];
}

// ============================================================================
// Periodic Table Elements (118 elements)
// ============================================================================
const PERIODIC_TABLE_SET = new Set([
  'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne',
  'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca',
  'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn',
  'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr', 'Rb', 'Sr', 'Y', 'Zr',
  'Nb', 'Mo', 'Tc', 'Ru', 'Rh', 'Pd', 'Ag', 'Cd', 'In', 'Sn',
  'Sb', 'Te', 'I', 'Xe', 'Cs', 'Ba', 'La', 'Ce', 'Pr', 'Nd',
  'Pm', 'Sm', 'Eu', 'Gd', 'Tb', 'Dy', 'Ho', 'Er', 'Tm', 'Yb',
  'Lu', 'Hf', 'Ta', 'W', 'Re', 'Os', 'Ir', 'Pt', 'Au', 'Hg',
  'Tl', 'Pb', 'Bi', 'Po', 'At', 'Rn', 'Fr', 'Ra', 'Ac', 'Th',
  'Pa', 'U', 'Np', 'Pu', 'Am', 'Cm', 'Bk', 'Cf', 'Es', 'Fm',
  'Md', 'No', 'Lr', 'Rf', 'Db', 'Sg', 'Bh', 'Hs', 'Mt', 'Ds',
  'Rg', 'Cn', 'Nh', 'Fl', 'Mc', 'Lv', 'Ts', 'Og'
]);

const SUB_MAP: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
};

const SUP_MAP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '⁻': '-'
};

// ============================================================================
// Normalisation (Section 4.2)
// ============================================================================

export function normaliseRawText(input: string): string {
  let s = input.trim();

  // Convert unicode subscripts
  s = s.replace(/[₀-₉]/g, (ch) => SUB_MAP[ch] || ch);

  // Convert unicode superscripts
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, (ch) => SUP_MAP[ch] || ch);

  // Replace hydrate dots / asterisks with '.'
  s = s.replace(/[·*]/g, '.');

  // Collapse whitespace
  s = s.replace(/\s+/g, ' ');

  return s;
}

// ============================================================================
// Formula Parsing Helpers
// ============================================================================

function cleanFormulaString(raw: string): string {
  // Strip organic bonds = and ≡ inside formula
  let s = raw.replace(/[=≡]/g, '');
  // Ignore hyphen between formula parts: letter/digit/) and followed by uppercase letter or (
  s = s.replace(/([A-Za-z0-9)\]])-([A-Z(])/g, '$1$2');
  // Square brackets behave like parentheses
  s = s.replace(/\[/g, '(').replace(/\]/g, ')');
  return s;
}

/**
 * Parses nested parentheses and hydrate dots into element counts.
 */
function parseAtomCounts(cleanStr: string): { ok: true; atoms: Record<string, number> } | { ok: false; message: string } {
  // Check for hydrate dot
  const parts = cleanStr.split('.');
  const totalAtoms: Record<string, number> = {};

  for (let idx = 0; idx < parts.length; idx++) {
    const part = parts[idx];
    if (!part) continue;

    let multiplier = 1;
    let subStr = part;

    // A hydrate part after dot can start with a multiplier (e.g. .6H2O or .2H2O)
    if (idx > 0) {
      const match = part.match(/^(\d+)(.*)$/);
      if (match) {
        multiplier = parseInt(match[1], 10);
        subStr = match[2];
      }
    }

    const subParsed = parseAtomBlock(subStr);
    if (!subParsed.ok) {
      return subParsed;
    }

    for (const [el, cnt] of Object.entries(subParsed.atoms)) {
      totalAtoms[el] = (totalAtoms[el] || 0) + cnt * multiplier;
    }
  }

  return { ok: true, atoms: totalAtoms };
}

function parseAtomBlock(s: string): { ok: true; atoms: Record<string, number> } | { ok: false; message: string } {
  const stack: Array<Record<string, number>> = [{}];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];

    if (ch === '(') {
      stack.push({});
      i++;
    } else if (ch === ')') {
      if (stack.length <= 1) {
        return { ok: false, message: `Mismatched parentheses in "${s}".` };
      }
      i++;
      let numStr = '';
      while (i < s.length && /\d/.test(s[i])) {
        numStr += s[i];
        i++;
      }
      const mult = numStr ? parseInt(numStr, 10) : 1;
      const top = stack.pop()!;
      const current = stack[stack.length - 1];
      for (const [el, cnt] of Object.entries(top)) {
        current[el] = (current[el] || 0) + cnt * mult;
      }
    } else if (/[A-Z]/.test(ch)) {
      let el = ch;
      i++;
      if (i < s.length && /[a-z]/.test(s[i])) {
        el += s[i];
        i++;
      }

      if (!PERIODIC_TABLE_SET.has(el)) {
        return { ok: false, message: `I don't recognise "${el}" as an element.` };
      }

      let numStr = '';
      while (i < s.length && /\d/.test(s[i])) {
        numStr += s[i];
        i++;
      }
      const cnt = numStr ? parseInt(numStr, 10) : 1;
      const current = stack[stack.length - 1];
      current[el] = (current[el] || 0) + cnt;
    } else {
      return { ok: false, message: `Unexpected character "${ch}" in formula "${s}".` };
    }
  }

  if (stack.length !== 1) {
    return { ok: false, message: `Unclosed parenthesis in "${s}".` };
  }

  return { ok: true, atoms: stack[0] };
}

// ============================================================================
// Species Parsing & Registry Disambiguation (Sections 4.3, 4.4, 4.5)
// ============================================================================

export function computeHillFormula(atoms: Record<string, number>): string {
  const keys = Object.keys(atoms);
  if (keys.length === 0) return '';

  const parts: string[] = [];
  const hasC = 'C' in atoms;

  if (hasC) {
    parts.push(atoms['C'] > 1 ? `C${atoms['C']}` : 'C');
    if ('H' in atoms) {
      parts.push(atoms['H'] > 1 ? `H${atoms['H']}` : 'H');
    }
    const remaining = keys.filter((k) => k !== 'C' && k !== 'H').sort();
    for (const k of remaining) {
      parts.push(atoms[k] > 1 ? `${k}${atoms[k]}` : k);
    }
  } else {
    const sorted = keys.sort();
    for (const k of sorted) {
      parts.push(atoms[k] > 1 ? `${k}${atoms[k]}` : k);
    }
  }

  return parts.join('');
}

interface RawTokenParts {
  coeff: number;
  coreToken: string;
  phase: Phase;
}

function parseTokenPrefixSuffix(raw: string): { ok: true; parts: RawTokenParts } | { ok: false; message: string } {
  let s = raw.trim();

  // Strip caret and curly braces used in charges (e.g. Ba^2+, SO4^{2-})
  s = s.replace(/[\^{}]/g, '');

  let phase: Phase = null;

  // Check phase markers
  if (s.endsWith('↓')) {
    phase = 's';
    s = s.slice(0, -1).trim();
  } else if (s.endsWith('↑')) {
    phase = 'g';
    s = s.slice(0, -1).trim();
  } else {
    const phaseMatch = s.match(/\((s|l|g|aq)\)$/);
    if (phaseMatch) {
      phase = phaseMatch[1] as Phase;
      s = s.slice(0, -phaseMatch[0].length).trim();
    }
  }

  // Check leading coefficient (e.g. "2Cl-", "5 Fe2+", "10FeSO4...")
  let coeff = 1;
  // Check for fractional or decimal coefficient
  if (/^(\d+\/\d+|\d*\.\d+)/.test(s)) {
    return { ok: false, message: 'Use whole-number coefficients.' };
  }

  const coeffMatch = s.match(/^(\d+)\s*(.+)$/);
  if (coeffMatch) {
    coeff = parseInt(coeffMatch[1], 10);
    s = coeffMatch[2].trim();
  }

  return { ok: true, parts: { coeff, coreToken: s, phase } };
}

function normaliseIonTokenForLookup(token: string): string {
  return token.replace(/\s+/g, '').replace(/[\^{}]/g, '');
}

function lookupSpeciesRegistry(formulaStr: string, registry: Registry): string | null {
  const norm = formulaStr.replace(/[\s()_=-]/g, '').toUpperCase();
  for (const [id, entry] of Object.entries(registry.species)) {
    for (const alias of entry.aliases) {
      if (alias.replace(/[\s()_=-]/g, '').toUpperCase() === norm) {
        return id;
      }
    }
  }
  return null;
}

/**
 * Resolves a core token into formula, charge, atom counts, and identity key.
 */
function resolveSpecies(
  raw: string,
  prefixSuffix: RawTokenParts,
  registry: Registry,
  chargeChoiceOverride?: number
): { ok: true; species: Species } | { ok: false; message: string } {
  const { coeff, coreToken, phase } = prefixSuffix;

  // 1. Electron check
  if (coreToken === 'e-' || coreToken === 'e⁻') {
    return {
      ok: true,
      species: {
        raw,
        coeff,
        formula: 'e-',
        charge: -1,
        phase: null,
        atoms: {},
        key: 'e-|-1',
      },
    };
  }

  // 2. Ion registry lookup
  const normLookup = normaliseIonTokenForLookup(coreToken);
  if (registry.ions[normLookup]) {
    const regIon = registry.ions[normLookup];
    const cleanFormula = cleanFormulaString(regIon.formula);
    const atomRes = parseAtomCounts(cleanFormula);
    if (!atomRes.ok) return atomRes;

    const speciesId = lookupSpeciesRegistry(regIon.formula, registry);
    const key = speciesId ?? `${computeHillFormula(atomRes.atoms)}|${regIon.charge}`;

    return {
      ok: true,
      species: {
        raw,
        coeff,
        formula: regIon.formula,
        charge: regIon.charge,
        phase,
        atoms: atomRes.atoms,
        key,
      },
    };
  }

  // 3. Space-separated charge (e.g. "CrO4 2-" or "CO3 2-")
  const spaceChargeMatch = coreToken.match(/^(.+)\s+(\d+)?([+-])$/);
  if (spaceChargeMatch) {
    const baseFormula = spaceChargeMatch[1].trim();
    const sign = spaceChargeMatch[3];
    const mag = spaceChargeMatch[2] ? parseInt(spaceChargeMatch[2], 10) : 1;
    const charge = sign === '+' ? mag : -mag;

    const cleanFormula = cleanFormulaString(baseFormula);
    const atomRes = parseAtomCounts(cleanFormula);
    if (!atomRes.ok) return atomRes;

    const speciesId = lookupSpeciesRegistry(baseFormula, registry);
    const key = speciesId ?? `${computeHillFormula(atomRes.atoms)}|${charge}`;

    return {
      ok: true,
      species: {
        raw,
        coeff,
        formula: baseFormula,
        charge,
        phase,
        atoms: atomRes.atoms,
        key,
      },
    };
  }

  // 4. Trailing charge sign pattern (e.g. "Ba2+", "Cl-", "Fe3+", "NH4+")
  let formulaStr = coreToken;
  let charge = 0;

  // Pattern with digits then sign: e.g. "Fe3+" or "CrO42-"
  const trailingDigitsSign = coreToken.match(/^(.+?)(\d+)?([+-])$/);
  if (trailingDigitsSign) {
    const sign = trailingDigitsSign[3];
    const digits = trailingDigitsSign[2];
    const base = trailingDigitsSign[1];

    if (chargeChoiceOverride !== undefined) {
      charge = chargeChoiceOverride;
      // If override charge magnitude matches digits, formula is base; else formula is base + digits
      if (digits && Math.abs(charge) === parseInt(digits, 10)) {
        formulaStr = base;
      } else {
        formulaStr = base + (digits || '');
      }
    } else if (digits) {
      // Ambiguous: digits could be charge magnitude OR subscript
      // Default: if base is letters only (like Fe3+), digits are charge magnitude.
      // If base ends with element and number (like CrO42-), digits are charge magnitude 2-.
      // By default here, interpret digits as charge magnitude
      charge = sign === '+' ? parseInt(digits, 10) : -parseInt(digits, 10);
      formulaStr = base;
    } else {
      charge = sign === '+' ? 1 : -1;
      formulaStr = base;
    }
  }

  const cleanFormula = cleanFormulaString(formulaStr);
  const atomRes = parseAtomCounts(cleanFormula);
  if (!atomRes.ok) return atomRes;

  const speciesId = lookupSpeciesRegistry(formulaStr, registry);
  const key = speciesId ?? `${computeHillFormula(atomRes.atoms)}|${charge}`;

  return {
    ok: true,
    species: {
      raw,
      coeff,
      formula: formulaStr,
      charge,
      phase,
      atoms: atomRes.atoms,
      key,
    },
  };
}

// ============================================================================
// Equation Parsing (Section 4.3)
// ============================================================================

export function parseEquation(input: string, registry: Registry): ParseResult {
  const norm = normaliseRawText(input);

  // Check arrow
  let arrowMatch: RegExpMatchArray | null = null;
  let reversible = false;

  // Reversible arrows first: <=>, <->, ⇌, ↔
  arrowMatch = norm.match(/(<=>|<->|⇌|↔)/);
  if (arrowMatch) {
    reversible = true;
  } else {
    // Forward arrows: ->, -->, →, ⟶, =>, ⇒
    arrowMatch = norm.match(/(-->|->|→|⟶|=>|⇒)/);
  }

  if (!arrowMatch || arrowMatch.index === undefined) {
    return {
      ok: false,
      issues: [{ message: "I can't find an arrow. Use -> or →." }],
    };
  }

  const leftStr = norm.slice(0, arrowMatch.index).trim();
  const rightStr = norm.slice(arrowMatch.index + arrowMatch[0].length).trim();

  if (!leftStr) {
    return { ok: false, issues: [{ message: 'No reactants found before the arrow.' }] };
  }
  if (!rightStr) {
    return { ok: false, issues: [{ message: 'No products found after the arrow.' }] };
  }

  // Check spacing around species-separating '+'
  // A '+' preceded by non-space and followed by letters/brackets indicates missing space
  // e.g. "Ba2++CrO4" or "A+B"
  const unspacedPlusRegex = /([A-Za-z0-9)\]+-])\+([A-Za-z([0-9])/;
  if (unspacedPlusRegex.test(leftStr) || unspacedPlusRegex.test(rightStr)) {
    return {
      ok: false,
      issues: [{ message: 'Put a space before each + that separates species (e.g. A + B).' }],
    };
  }

  // Split species: A '+' is a separator if preceded by whitespace
  // Regex: /(?<=\s)\+/ or split with custom parser
  const splitSpecies = (sideStr: string): string[] => {
    const tokens: string[] = [];
    let current = '';
    const parts = sideStr.split(' ');

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p === '+') {
        if (current.trim()) {
          tokens.push(current.trim());
          current = '';
        }
      } else if (p.startsWith('+') && p.length > 1) {
        // e.g. "+ 2H2O"
        if (current.trim()) {
          tokens.push(current.trim());
        }
        current = p.slice(1);
      } else {
        current = current ? `${current} ${p}` : p;
      }
    }
    if (current.trim()) {
      tokens.push(current.trim());
    }
    return tokens.filter((t) => t.length > 0);
  };

  const leftTokens = splitSpecies(leftStr);
  const rightTokens = splitSpecies(rightStr);

  if (leftTokens.length === 0) {
    return { ok: false, issues: [{ message: 'No reactants found before the arrow.' }] };
  }
  if (rightTokens.length === 0) {
    return { ok: false, issues: [{ message: 'No products found after the arrow.' }] };
  }

  // Parse each token
  const reactants: Species[] = [];
  const products: Species[] = [];

  for (const t of leftTokens) {
    const pre = parseTokenPrefixSuffix(t);
    if (!pre.ok) return { ok: false, issues: [{ message: pre.message }] };
    const spec = resolveSpecies(t, pre.parts, registry);
    if (!spec.ok) return { ok: false, issues: [{ message: spec.message }] };
    reactants.push(spec.species);
  }

  for (const t of rightTokens) {
    const pre = parseTokenPrefixSuffix(t);
    if (!pre.ok) return { ok: false, issues: [{ message: pre.message }] };
    const spec = resolveSpecies(t, pre.parts, registry);
    if (!spec.ok) return { ok: false, issues: [{ message: spec.message }] };
    products.push(spec.species);
  }

  return {
    ok: true,
    eq: {
      reactants,
      products,
      reversible,
    },
  };
}

// ============================================================================
// Balance Checking (Section 4.6)
// ============================================================================

export function checkBalance(eq: ParsedEquation): BalanceReport {
  const leftAtoms: Record<string, number> = {};
  const rightAtoms: Record<string, number> = {};
  let leftCharge = 0;
  let rightCharge = 0;

  for (const sp of eq.reactants) {
    leftCharge += sp.coeff * sp.charge;
    for (const [el, cnt] of Object.entries(sp.atoms)) {
      leftAtoms[el] = (leftAtoms[el] || 0) + sp.coeff * cnt;
    }
  }

  for (const sp of eq.products) {
    rightCharge += sp.coeff * sp.charge;
    for (const [el, cnt] of Object.entries(sp.atoms)) {
      rightAtoms[el] = (rightAtoms[el] || 0) + sp.coeff * cnt;
    }
  }

  const allElements = Array.from(new Set([...Object.keys(leftAtoms), ...Object.keys(rightAtoms)])).sort();
  const unbalancedElements: string[] = [];

  for (const el of allElements) {
    if ((leftAtoms[el] || 0) !== (rightAtoms[el] || 0)) {
      unbalancedElements.push(el);
    }
  }

  const chargeBalanced = leftCharge === rightCharge;
  if (!chargeBalanced) {
    unbalancedElements.push('charge');
  }

  const atomsBalanced = unbalancedElements.filter((e) => e !== 'charge').length === 0;
  const balanced = atomsBalanced && chargeBalanced;

  return {
    balanced,
    atomsBalanced,
    chargeBalanced,
    unbalancedElements,
  };
}

// ============================================================================
// Formatting for Display (Section 4.8)
// ============================================================================

export function formatSpecies(s: Species): {
  text: string;
  parts: Array<{ t: 'text' | 'sub' | 'sup'; v: string }>;
} {
  const parts: Array<{ t: 'text' | 'sub' | 'sup'; v: string }> = [];

  if (s.coeff > 1) {
    parts.push({ t: 'text', v: `${s.coeff} ` });
  }

  if (s.formula === 'e-') {
    parts.push({ t: 'text', v: 'e' });
    parts.push({ t: 'sup', v: '-' });
  } else {
    // Parse formula to sub/text parts
    // Digits following a letter or closing bracket/parenthesis become sub
    const formulaRegex = /([A-Za-z()[\]]+|\d+)/g;
    const formulaTokens = s.formula.match(formulaRegex) || [s.formula];

    for (let idx = 0; idx < formulaTokens.length; idx++) {
      const tok = formulaTokens[idx];
      if (/^\d+$/.test(tok) && idx > 0) {
        parts.push({ t: 'sub', v: tok });
      } else {
        parts.push({ t: 'text', v: tok });
      }
    }

    if (s.charge !== 0) {
      const sign = s.charge > 0 ? '+' : '-';
      const mag = Math.abs(s.charge);
      const chargeStr = mag > 1 ? `${mag}${sign}` : sign;
      parts.push({ t: 'sup', v: chargeStr });
    }
  }

  if (s.phase) {
    parts.push({ t: 'text', v: `(${s.phase})` });
  }

  const fullText = parts.map((p) => p.v).join('');
  return { text: fullText, parts };
}

// ============================================================================
// Grading & Matching against Reaction Bank (Section 4.7)
// ============================================================================

function cancelSpectators(
  reactants: Species[],
  products: Species[]
): { netReactants: Record<string, number>; netProducts: Record<string, number> } {
  const rCounts: Record<string, number> = {};
  const pCounts: Record<string, number> = {};

  for (const sp of reactants) {
    rCounts[sp.key] = (rCounts[sp.key] || 0) + sp.coeff;
  }
  for (const sp of products) {
    pCounts[sp.key] = (pCounts[sp.key] || 0) + sp.coeff;
  }

  // Cancel common keys
  const commonKeys = Object.keys(rCounts).filter((k) => k in pCounts);
  for (const k of commonKeys) {
    const common = Math.min(rCounts[k], pCounts[k]);
    rCounts[k] -= common;
    pCounts[k] -= common;
    if (rCounts[k] === 0) delete rCounts[k];
    if (pCounts[k] === 0) delete pCounts[k];
  }

  return { netReactants: rCounts, netProducts: pCounts };
}

function checkMultisetScalarMatch(
  studentMap: Record<string, number>,
  bankMap: Record<string, number>
): { matches: boolean; scalar: number } {
  const studentKeys = Object.keys(studentMap).sort();
  const bankKeys = Object.keys(bankMap).sort();

  if (studentKeys.length !== bankKeys.length) return { matches: false, scalar: 1 };
  for (let i = 0; i < studentKeys.length; i++) {
    if (studentKeys[i] !== bankKeys[i]) return { matches: false, scalar: 1 };
  }

  if (studentKeys.length === 0) return { matches: true, scalar: 1 };

  const firstKey = studentKeys[0];
  const ratio = studentMap[firstKey] / bankMap[firstKey];
  if (!Number.isInteger(ratio) || ratio <= 0) return { matches: false, scalar: ratio };

  for (const k of studentKeys) {
    if (studentMap[k] !== bankMap[k] * ratio) {
      return { matches: false, scalar: ratio };
    }
  }

  return { matches: true, scalar: ratio };
}

export function gradeEquation(
  input: string,
  bank: ReactionEntry[],
  registry: Registry,
  opts?: { onlyEntryIds?: string[] }
): GradeResult {
  // 1. Parse input
  const parseRes = parseEquation(input, registry);
  if (!parseRes.ok) {
    return {
      status: 'parse-error',
      lines: parseRes.issues.map((i) => ({ tone: 'error', text: i.message })),
    };
  }

  const parsed = parseRes.eq;

  // 2. Balance Check
  const balance = checkBalance(parsed);
  if (!balance.balanced) {
    const issues = balance.unbalancedElements;
    const hasCharge = issues.includes('charge');
    const atomIssues = issues.filter((e) => e !== 'charge');

    let text = 'The equation is not balanced.';
    if (atomIssues.length > 0 && hasCharge) {
      text = `The equation is not balanced for: ${atomIssues.join(', ')} and net charge.`;
    } else if (atomIssues.length > 0) {
      text = `The equation is not balanced for: ${atomIssues.join(', ')}.`;
    } else if (hasCharge) {
      text = 'The equation is not balanced for electric charge (reactants and products have different net charges).';
    }

    return {
      status: 'unbalanced',
      parsed,
      lines: [{ tone: 'error', text }],
    };
  }

  // 3. Match against bank
  const studentNet = cancelSpectators(parsed.reactants, parsed.products);

  // Filter bank if practice mode requested only specific entry IDs
  const searchBank = opts?.onlyEntryIds && opts.onlyEntryIds.length > 0
    ? bank.filter((e) => opts.onlyEntryIds!.includes(e.id))
    : bank;

  let bestNearEntry: ReactionEntry | null = null;
  let bestNearSimilarity = 0;
  let nearDiffReason: 'products' | 'reactants' | 'general' = 'general';

  for (const entry of searchBank) {
    for (const formStr of entry.forms) {
      const formParsed = parseEquation(formStr, registry);
      if (!formParsed.ok) continue;

      const bankNet = cancelSpectators(formParsed.eq.reactants, formParsed.eq.products);

      // Check exact match on reactants and products
      const matchR = checkMultisetScalarMatch(studentNet.netReactants, bankNet.netReactants);
      const matchP = checkMultisetScalarMatch(studentNet.netProducts, bankNet.netProducts);

      if (matchR.matches && matchP.matches && matchR.scalar === matchP.scalar) {
        // EXACT MATCH!
        const lines: FeedbackLine[] = [
          { tone: 'success', text: `Balanced! Recognized syllabus reaction: ${entry.title}.` },
        ];

        // Soft style notes
        if (matchR.scalar > 1) {
          lines.push({ tone: 'info', text: 'Reduce the coefficients to the smallest whole numbers.' });
        }

        // Check precipitate/gas phase annotations
        for (const bankProd of formParsed.eq.products) {
          if (bankProd.phase === 's') {
            const studentProd = parsed.products.find((p) => p.key === bankProd.key);
            if (studentProd && !studentProd.phase) {
              lines.push({ tone: 'info', text: 'Mark the precipitate with ↓ or (s).' });
              break;
            }
          }
          if (bankProd.phase === 'g') {
            const studentProd = parsed.products.find((p) => p.key === bankProd.key);
            if (studentProd && !studentProd.phase) {
              lines.push({ tone: 'info', text: 'Mark the evolved gas with ↑ or (g).' });
              break;
            }
          }
        }

        if (entry.conditions) {
          lines.push({ tone: 'info', text: `Conditions to quote in your answer: ${entry.conditions}` });
        }

        return {
          status: 'correct',
          parsed,
          matchedEntryId: entry.id,
          lines,
        };
      }

      // Check Near Miss
      // Jaccard similarity over side:key strings
      const studentSideKeys = new Set([
        ...Object.keys(studentNet.netReactants).map((k) => `r:${k}`),
        ...Object.keys(studentNet.netProducts).map((k) => `p:${k}`),
      ]);
      const bankSideKeys = new Set([
        ...Object.keys(bankNet.netReactants).map((k) => `r:${k}`),
        ...Object.keys(bankNet.netProducts).map((k) => `p:${k}`),
      ]);

      const intersect = new Set([...studentSideKeys].filter((x) => bankSideKeys.has(x)));
      const union = new Set([...studentSideKeys, ...bankSideKeys]);
      const similarity = union.size > 0 ? intersect.size / union.size : 0;

      const studentRKeys = Object.keys(studentNet.netReactants).sort().join(',');
      const bankRKeys = Object.keys(bankNet.netReactants).sort().join(',');
      const identicalReactants = studentRKeys === bankRKeys && studentRKeys.length > 0;

      if (identicalReactants || similarity >= 0.5) {
        if (similarity > bestNearSimilarity || identicalReactants) {
          bestNearSimilarity = similarity;
          bestNearEntry = entry;
          if (identicalReactants) {
            nearDiffReason = 'products';
          } else {
            nearDiffReason = 'general';
          }
        }
      }
    }
  }

  // If a near-miss entry was identified
  if (bestNearEntry) {
    const lines: FeedbackLine[] = [];
    if (nearDiffReason === 'products') {
      lines.push({
        tone: 'warn',
        text: "Your reactants match a known test, but the products don't.",
      });
    } else {
      lines.push({
        tone: 'warn',
        text: 'Close to a known syllabus test, but some species or products differ.',
      });
    }

    if (bestNearEntry.hint) {
      lines.push({ tone: 'info', text: bestNearEntry.hint });
    }

    return {
      status: 'near-miss',
      parsed,
      nearEntryId: bestNearEntry.id,
      lines,
    };
  }

  // 4. Balanced but unrecognised
  return {
    status: 'balanced-unrecognised',
    parsed,
    lines: [
      {
        tone: 'info',
        text: "Balanced. This reaction isn't in this lab's reaction bank, so I can't confirm it's part of the syllabus.",
      },
    ],
  };
}
