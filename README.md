# Virtual Practical Examination Simulators (Physics & Chemistry)

> **CBSE / Senior Secondary Class 11 & 12 Advanced Laboratory Simulation Suite**  
> An exam-grade, zero-hand-holding, analog-first virtual practical laboratory simulator built for authentic scientific deduction, empirical observation, and procedural rigor.

---

## 📖 Executive Summary & Core Philosophy

This platform is a high-fidelity, interactive simulation environment for **CBSE Class 12 / Senior Secondary Physics and Chemistry Practical Examinations**. Unlike typical commercial educational applications that provide step-by-step guidance, auto-identifications, digital readouts, or formula overlays, this simulator enforces the **rigorous constraints of a real offline practical board examination**.

### The Non-Negotiable Pedagogical Axioms

1. **Zero Auto-Identification & Zero Spoiler Labels**:
   - The simulator **never** reveals an identity like *"Barium ion confirmed"*, *"This is an aldehyde"*, or *"Wire resistance = 2.45 Ω"*.
   - The UI outputs **strictly observable phenomena**: color shifts, precipitate textures, effervescence rates, odor cues described objectively, flame spectral emissions, needle deflections, and liquid meniscus curvature.
   - The student must record observations, perform group separations, balance equations, and deduce identities entirely on their own lab record sheet.

2. **Analog-First Instrument Interaction**:
   - **No digital numeric readouts** for experimental measurements.
   - Titration volume is read off a 50 mL SVG burette with 0.1 mL physical graduations using an interactive **optical meniscus loupe (magnifier)**.
   - Wire diameters are measured using an interactive **Micrometer Screw Gauge** with a circular scale (0.01 mm precision) and zero-error calibration.
   - Electrical currents and voltages are read off **moving-coil analog pointer meters** with knife-edge needles and anti-parallax mirror backing stripes.
   - Meter bridge null points are determined by observing **galvanometer needle deflections** across a 100 cm graduated slide wire.

3. **Authentic Experimental Penalties (Real Consequences for Bad Technique)**:
   - *Omission of Acid in Redox Titration*: Omitting dilute $\text{H}_2\text{SO}_4$ does not merely display a tooltip—it precipitates dark brown, insoluble manganese dioxide ($\text{MnO}_2$) sludge, ruining the titration.
   - *Failure to Heat Oxalic Acid*: Titrating cold oxalic acid causes sluggish, delayed decolorization because the reaction rate is kinetically suppressed below $60^\circ\text{C}$.
   - *Temperature Neglect in Diazotisation*: Adding cold $\text{NaNO}_2$ to an aniline solution at room temperature without prior ice-bath chilling ($0^\circ–5^\circ\text{C}$) results in rapid thermal decomposition with nitrogen gas bubbling, yielding **zero azo dye** upon $\beta$-naphthol addition.
   - *Unheated Phthalein Fusion*: Adding alkali without fusing phenol and phthalic anhydride in a boiling water bath results in a completely colorless liquid (no phenolphthalein synthesized).

4. **Self-Check Deduction Engine with Pedagogical Feedback**:
   - A dedicated verification portal allows students to submit their final deduction after completing their manual notebook entries.
   - Instead of binary right/wrong answers, the engine provides **intelligent, pedagogical feedback** (e.g., *"Partially correct: You identified an aldehyde (-CHO), but this sample reduces Fehling's solution, confirming it is an aliphatic aldehyde, not aromatic."*).

---

## 🛠️ Technology Stack & Architecture

- **Framework**: [Next.js 15.2.4](https://nextjs.org/) (App Router, Static Site Generation enabled)
- **Frontend Core**: [React 19](https://react.dev/), [TypeScript 5](https://www.typescriptlang.org/) (Strict Mode)
- **Styling & UI**: [Tailwind CSS v3.4](https://tailwindcss.com/), [Lucide React](https://lucide.dev/) (Iconography), [Framer Motion](https://www.framer.com/motion/) (Physics-driven transitions & micro-interactions)
- **Circuit Simulation Core**: Custom Modified Nodal Analysis (MNA) matrix solver with Gaussian elimination written in pure TypeScript (`src/lib/circuitEngine.ts`).
- **State Management & Determinism**:
  - Zero external state bloat; pure reactive React state machines.
  - Deterministic pseudo-random seed generation via `sessionSeed` and `sessionStorage` persistence.
  - Weighted distribution schedulers ensuring systematic exposure to high-complexity exam salts (e.g., guaranteed Lead Acetate appearance every 2 salts).

---

## 📂 Repository Structure

```
language_parser/
├── src/
│   ├── app/
│   │   ├── globals.css                # Custom animations, SVG effects & color variables
│   │   ├── layout.tsx                 # Root layout with dark laboratory theme
│   │   ├── not-found.tsx              # Fallback 404 page
│   │   └── page.tsx                   # Main entry point (Chemistry/Physics Lab Switcher)
│   ├── components/
│   │   ├── chemistry/
│   │   │   ├── AnalogBurette.tsx      # SVG 50 mL burette with 0.1 mL ticks & optical loupe
│   │   │   ├── ChemicalTestTube.tsx   # Interactive SVG tube (fill %, precipitates, mirrors, layers)
│   │   │   ├── chemistryData.ts       # Chemical database, reaction matrix, & deduction checker
│   │   │   ├── ChemistryLabApp.tsx    # Chemistry master suite container (Sections 1, 2, 3)
│   │   │   ├── ChemistryNotebookTable.tsx # Editable student observation sheet
│   │   │   ├── FlameTestView.tsx      # Nichrome loop burner flame with cobalt blue glass
│   │   │   ├── OrganicTestsWorkbench.tsx  # Section 3: Organic functional group workbench
│   │   │   ├── RedoxTitrationWorkbench.tsx # Section 2: KMnO4 redox titration workbench
│   │   │   └── SaltAnalysisWorkbench.tsx  # Section 1: Qualitative salt analysis workbench
│   │   └── physics/
│   │       ├── AnalogMeter.tsx        # Moving-coil voltmeter, ammeter, galvanometer
│   │       ├── CircuitDiagrams.tsx    # Schematic SVG circuit diagrams
│   │       ├── CircuitWorkbench.tsx   # Interactive wiring workbench (canvas/drag-to-connect)
│   │       ├── Exp1Resistivity.tsx    # Experiment 1: Ohm's Law & Wire Resistivity
│   │       ├── Exp2MeterBridge.tsx    # Experiment 2: Unknown Resistance via Meter Bridge
│   │       ├── Exp3SeriesParallel.tsx # Experiment 3: Verification of Series & Parallel Laws
│   │       ├── Exp4Galvanometer.tsx   # Experiment 4: Half-deflection & Meter Conversion
│   │       ├── FormulaBox.tsx         # Reference mathematical formulas
│   │       ├── GraphPaperCanvas.tsx   # Virtual mm-grid graph canvas with linear regression
│   │       ├── LabNotebookTable.tsx   # Physics experimental data recording table
│   │       ├── MeterBridgeInteractive.tsx # 100 cm slide-wire with sliding jockey
│   │       ├── PhysicsLabApp.tsx      # Physics master suite container
│   │       ├── ResistanceBoxControl.tsx # Virtual resistance box with pullable brass plugs
│   │       ├── ScrewGauge.tsx         # Micrometer screw gauge with circular scale & ratchet
│   │       └── VivaAccordion.tsx      # Oral viva-voce preparation questions
│   ├── lib/
│   │   ├── circuitEngine.ts           # Modified Nodal Analysis (MNA) circuit solver
│   │   └── seededRandom.ts            # Deterministic seeded random number generator
│   └── types/
│       └── physics.ts                 # Type contracts for physics apparatus & trials
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── README.md
```

---

## 🧪 Module 1: Chemistry Laboratory Suite

### Section 1: Qualitative Inorganic Salt Analysis

The qualitative salt analysis simulator accurately replicates the systematic cation and anion identification schema defined in the official NCERT / CBSE laboratory manual.

#### 1. Unknown Salt Pool (13 Authentic Salts)
1. **$\text{NH}_4\text{Cl}$**: Sublimes with dense white fumes; Group 0 ($\text{NaOH} + \Delta \rightarrow \text{NH}_3$ smell, white fumes with $\text{HCl}$ rod); $\text{AgNO}_3 \rightarrow$ curdy white ppt soluble in excess $\text{NH}_4\text{OH}$.
2. **$\text{NH}_4\text{Br}$**: Sublimes; Group 0; $\text{AgNO}_3 \rightarrow$ pale yellow ppt sparingly soluble in $\text{NH}_4\text{OH}$; $\text{Cl}_2\text{ water} + \text{CCl}_4 \rightarrow$ orange-brown globule.
3. **$(\text{NH}_4)_2\text{CO}_3$**: Pungent ammonia smell in cold; brisk effervescence with dilute acids ($\text{CO}_2$ turns lime water milky, clears in excess); Group 0 positive.
4. **$\text{CaCO}_3$**: Insoluble in water, dissolves in dilute $\text{HCl}$ with effervescence; Group V white carbonate ppt; brick-red flame; dense white ppt with ammonium oxalate.
5. **$\text{BaCl}_2$**: Highly soluble in water; apple-green flame; Group V white carbonate ppt; confirmatory $\text{K}_2\text{CrO}_4 \rightarrow$ bright canary-yellow $\text{BaCrO}_4$ ppt.
6. **$\text{Ba}(\text{NO}_3)_2$**: Decrepitation upon dry heating; apple-green flame; brown ring test positive; copper turnings $+ \text{conc. } \text{H}_2\text{SO}_4 \rightarrow$ dense reddish-brown $\text{NO}_2$ gas and blue-green solution.
7. **$\text{SrCl}_2$**: Radiant crimson-red flame; Group V white carbonate ppt; $\text{K}_2\text{CrO}_4 \rightarrow$ clear (no yellow ppt, ruling out $\text{Ba}^{2+}$); $(\text{NH}_4)_2\text{SO}_4 + \Delta + \text{scratching} \rightarrow$ white $\text{SrSO}_4$ ppt.
8. **$\text{Al}_2(\text{SO}_4)_3$**: Group III ($\text{NH}_4\text{Cl} + \text{NH}_4\text{OH} \rightarrow$ white gelatinous $\text{Al}(\text{OH})_3$ ppt dissolving in excess $\text{NaOH}$); Blue Lake test positive; $\text{BaCl}_2 \rightarrow$ white $\text{BaSO}_4$ ppt insoluble in conc. $\text{HCl}$.
9. **$\text{ZnSO}_4$**: Dry heating yields yellow solid when hot, white when cold ($\text{ZnO}$); Group IV ($\text{NH}_4\text{Cl} + \text{NH}_4\text{OH} + \text{H}_2\text{S} \rightarrow$ greyish-white $\text{ZnS}$ ppt); potassium ferrocyanide $\rightarrow$ bluish-white ppt.
10. **$\text{MgSO}_4$**: Group VI cation; $\text{Na}_2\text{HPO}_4 + \text{scratching inner walls} \rightarrow$ white crystalline precipitate of $\text{Mg}(\text{NH}_4)\text{PO}_4$ adhering to glass; $\text{BaCl}_2 \rightarrow$ insoluble white ppt.
11. **$\text{MgCO}_3$**: Insoluble in water, dissolves in dil. $\text{HCl}$ with brisk effervescence ($\text{CO}_2$); Group VI positive.
12. **$\text{SrCO}_3$**: Insoluble in water, dissolves in dilute $\text{HCl}$ with effervescence to form clear Original Solution; radiant crimson-red flame; Group V dense white carbonate ppt; $(\text{NH}_4)_2\text{SO}_4 \rightarrow$ white $\text{SrSO}_4$ ppt.
13. **$\text{Pb}(\text{CH}_3\text{COO})_2$ (Lead Acetate)**:
    - *Solubility*: Soluble in water (O.S. must be prepared in water). Adding dilute $\text{HCl}$ to the solid causes immediate precipitation of chalky white $\text{PbCl}_2$ with vinegar odor.
    - *Acid Radical ($\text{CH}_3\text{COO}^-$)*: Dilute $\text{H}_2\text{SO}_4 \rightarrow$ vinegar odor; Ester test $\rightarrow$ pleasant fruity ethyl acetate fragrance; Neutral $\text{FeCl}_3 \rightarrow$ deep blood-red coloration, boiling deposits reddish-brown basic ferric acetate ppt.
    - *Basic Radical ($\text{Pb}^{2+}$)*: Group I ($\text{O.S.} + \text{dil. } \text{HCl} \rightarrow$ white $\text{PbCl}_2$ ppt that dissolves on boiling and recrystallizes on cooling); $\text{KI} \rightarrow$ canary-yellow $\text{PbI}_2$ ppt which dissolves on boiling and recrystallizes as glistening **"Golden Rain"** spangles on cooling; $\text{K}_2\text{CrO}_4 \rightarrow$ yellow $\text{PbCrO}_4$ ppt soluble in excess $\text{NaOH}$.

#### 2. Workstation Operations & Laboratory Realism
- **4-Stand Test Tube Rack**: Tube 1 holds the stock Original Solution (O.S.), while Tubes 2, 3, and 4 allow students to run parallel group eliminations and confirmatory tests.
- **Cool Tube under Cold Tap Water**: Specifically implemented for lead chemistry—boiling precipitates followed by cold tap cooling triggers the authentic recrystallization and Golden Rain effect.
- **Lime Water Delivery Tube**: Supports two consecutive stages—initial milkiness ($\text{CaCO}_3$ formation) followed by clearing of milkiness upon extended bubbling ($\text{Ca}(\text{HCO}_3)_2$ formation).
- **Glass Rod Fume Tests**:
  - Rod dipped in conc. $\text{HCl}$ held over mouth of tube produces dense white fumes of $\text{NH}_4\text{Cl}$.
  - Rod dipped in $\text{NH}_4\text{OH}$ held over mouth produces dense white fumes with evolved $\text{HCl}$ gas.
- **Flame Test Modal with Cobalt Blue Glass Filter**:
  - Cleans platinum/nichrome loop in conc. $\text{HCl}$, picks up salt, holds in non-luminous flame.
  - Realistic spectral colors: Crimson red ($\text{Sr}^{2+}$), Apple green ($\text{Ba}^{2+}$), Brick red ($\text{Ca}^{2+}$).
  - Toggling cobalt glass filters sodium flare and confirms strontium (appears purple-red) and calcium (appears light green).
- **Weighted Exam Cadence**: Seed calculation engine guarantees Lead Acetate on every alternate session (every 2 salts, 50% frequency) to ensure students practice Group I and acetate chemistry thoroughly.

---

### Section 2: Redox Titration ($\text{KMnO}_4$ Volumetric Analysis)

Simulates standardizing unknown potassium permanganate against secondary standard **Mohr's Salt** ($\text{FeSO}_4\cdot(\text{NH}_4)_2\text{SO}_4\cdot 6\text{H}_2\text{O}$) and primary standard **Oxalic Acid** ($\text{H}_2\text{C}_2\text{O}_4\cdot 2\text{H}_2\text{O}$).

#### 1. Hardware Simulation & Visual Mechanics
- **50 mL Analog SVG Burette**:
  - 0.1 mL increment tick marks with millimeter sub-divisions.
  - True physical liquid column with realistic surface tension meniscus.
  - **Optical Meniscus Loupe**: Interactive floating circular magnifying lens allowing readings down to $\pm 0.05\text{ mL}$ with zero numeric readouts.
- **Stopcock Flow Modes**: Off, Slow Dropwise (0.05 mL increments), Medium Drip, Rapid Stream.
- **Conical Flask Physics**: Animated liquid depth, fluid swirling wave keyframes during active stirring, and authentic redox color progression.

#### 2. Chemical Kinetics & Failure Modes
- **Equivalence Point Sharpness**:
  - Color transition from clear water-white to a **faint, permanent pink** ($\text{Mn}^{2+}$ self-indicator) within a single drop ($0.05\text{ mL}$) of the stoichiometric endpoint.
  - Over-titration yields an unsightly deep magenta/purple color, signaling excessive titrant.
- **Acid Deficiency Penalty**:
  - Titrating without adding a test-tube full of dilute $\text{H}_2\text{SO}_4$ produces a murky brown precipitate of $\text{MnO}_2$ due to incomplete reduction in insufficiently acidic medium.
- **Oxalic Acid Thermal Activation**:
  - Heating the conical flask to $60^\circ\text{C}–70^\circ\text{C}$ is strictly required. If titrated cold, decolorization is extremely sluggish because the autocatalytic reaction ($\text{Mn}^{2+}$) requires activation energy.

---

### Section 3: Organic Functional Group Detection

Covers all 7 major functional group families through 10 authentic unknown compounds and 21 categorized diagnostic reagents.

#### 1. Unknown Organic Compounds Pool
| ID | Compound | Class | Structural Formula | Key Diagnostic Signature |
|---|---|---|---|---|
| `OG1` | Acetaldehyde | Aliphatic Aldehyde | $\text{CH}_3\text{CHO}$ | Positive 2,4-DNP, Tollens' silver mirror, Fehling's red $\text{Cu}_2\text{O}$ ppt |
| `OG2` | Benzaldehyde | Aromatic Aldehyde | $\text{C}_6\text{H}_5\text{CHO}$ | Positive 2,4-DNP, Tollens' silver mirror, **negative** Fehling's, bitter almond odor |
| `OG3` | Acetone | Methyl Ketone | $\text{CH}_3\text{COCH}_3$ | Positive 2,4-DNP, negative Tollens'/Fehling's, canary-yellow Iodoform ppt |
| `OG4` | Acetic Acid | Aliphatic Acid | $\text{CH}_3\text{COOH}$ | Pungent vinegar smell, turns blue litmus red, brisk $\text{NaHCO}_3$ effervescence |
| `OG5` | Benzoic Acid | Aromatic Acid | $\text{C}_6\text{H}_5\text{COOH}$ | White crystalline solid, brisk $\text{NaHCO}_3$ effervescence, buff ferric ppt |
| `OG6` | Ethanol | Primary Alcohol | $\text{C}_2\text{H}_5\text{OH}$ | Neutral to litmus, cherry-red CAN response, negative Lucas at room temp |
| `OG7` | tert-Butyl Alcohol | Tertiary Alcohol | $(\text{CH}_3)_3\text{COH}$ | Positive CAN test, **immediate** dense white cloudiness with Lucas reagent |
| `OG8` | Phenol | Phenol | $\text{C}_6\text{H}_5\text{OH}$ | Violet-purple neutral $\text{FeCl}_3$, white $\text{Br}_2$ ppt, **intense pink Phthalein dye** |
| `OG9` | Aniline | $1^\circ$ Aromatic Amine | $\text{C}_6\text{H}_5\text{NH}_2$ | Fishy odor, turns red litmus blue, foul Carbylamine stench, scarlet Azo dye |
| `OG10`| Cinnamic Acid | Unsaturated Acid | $\text{C}_6\text{H}_5\text{CH}=\text{CHCOOH}$ | Decolorizes $\text{Br}_2/\text{CCl}_4$, brisk $\text{NaHCO}_3$ effervescence, fruity ester |

#### 2. Advanced Diagnostic Reactions Implemented
1. **Phthalein Dye Test (Phthalic Anhydride Test for Phenols)**:
   - Sample $+$ Phthalic Anhydride powder $+$ conc. $\text{H}_2\text{SO}_4$ heated in water bath to fuse $\rightarrow$ poured into dilute $\text{NaOH}$ (or direct addition of $10\%\text{ NaOH}$).
   - Phenol immediately flashes into an **intense, brilliant deep pink / magenta-fuchsia coloration** (quinonoid disodium phenolphthalein salt).
   - Non-phenols dissolve into a completely colorless liquid.
   - If water-bath heating is omitted, no condensation occurs and the solution remains colorless.
2. **Unsaturation Test ($\text{Br}_2 / \text{CCl}_4$ with Shaking)**:
   - Sample $+$ $\text{CCl}_4$ $+$ Bromine water dropwise $\rightarrow$ interactive 1.2-second tube vibration animation.
   - Unsaturated double bond (`OG10` Cinnamic acid) rapidly decolorizes the orange bromine solution to crystal clear without precipitate.
   - Saturated compounds stubbornly retain orange color.
3. **$\text{NaOH}$ Solubility Discrimination**:
   - Phenols, carboxylic acids, and low-molecular aldehydes dissolve completely in $10\%\text{ NaOH}$.
   - Neutral/insoluble compounds (e.g. Benzaldehyde, Aniline) remain as separated oily globules.
4. **Esterification Test**:
   - Carboxylic acid $+$ Ethanol $+$ conc. $\text{H}_2\text{SO}_4$ heated in water bath, then poured into cold water or $5\%\text{ Na}_2\text{CO}_3$.
   - Yields floating oily ester droplets emitting a distinct sweet, fruity apple fragrance.
5. **Carbylamine Isocyanide Test**:
   - Primary amine (`OG9` Aniline) $+$ $\text{CHCl}_3$ $+$ alcoholic $\text{KOH}$ warmed gently.
   - Emits an intolerable, extremely offensive isocyanide stench with animated foul vapor wisps and warning banner.
6. **Diazotisation & Azo Dye Coupling ($0^\circ–5^\circ\text{C}$ Sensitivity)**:
   - Primary aromatic amine in dilute $\text{HCl}$ chilled in Ice Bath, treated with cold $\text{NaNO}_2$, then coupled with alkaline $\beta$-naphthol.
   - Produces a brilliant scarlet / orange-red azo dye precipitate.
   - If the ice bath is omitted and reactants are mixed above $5^\circ\text{C}$, the diazonium salt decomposes with $N_2$ bubbles, resulting in zero dye.
7. **Lucas Test Kinetics**:
   - Tertiary alcohol (`OG7`): Immediate dense white cloudiness/turbidity within seconds.
   - Primary alcohol (`OG6`): Solution remains clear at room temperature; turbidity does not form.

---

## ⚡ Module 2: Physics Laboratory Suite

### Core Simulation Engine: Modified Nodal Analysis (`circuitEngine.ts`)
The electrical circuit workbench is powered by an engine executing real-time **Modified Nodal Analysis (MNA)**:
- Solves linear network systems of arbitrary topology using matrix formulation:
  $$\mathbf{G} \cdot \mathbf{v} + \mathbf{B} \cdot \mathbf{i} = \mathbf{J}$$
- Gaussian elimination with partial pivoting solves node voltages and branch currents simultaneously.
- Handles floating sub-networks using Union-Find disjoint sets.
- Models non-ideal instrument properties: internal resistance of ammeters ($0.05\,\Omega$), voltmeters ($10\,\text{k}\Omega$), and galvanometers ($100\,\Omega$), along with contact resistance and thermal drift noise.

---

### Experiment 1: Ohm's Law & Wire Resistivity
- **Objective**: Determine the resistance per unit length and resistivity ($\rho$) of a given wire:
  $$\rho = \frac{R \cdot \pi d^2}{4 L}$$
- **Virtual Micrometer Screw Gauge**:
  - 0.5 mm main scale pitch with 50 or 100 circular divisions ($0.01\text{ mm}$ least count).
  - Ratchet friction mechanism, linear scale uncovered as thimble rotates, positive/negative zero error correction.
- **Analog Moving-Coil Meters**:
  - Ammeter ($0–1.5\text{ A}$ / $0–3\text{ A}$) and Voltmeter ($0–3\text{ V}$ / $0–6\text{ V}$) with physical needle deflection, anti-parallax mirror stripe, and zero calibration knob.
- **Interactive Millimeter Graph Paper Canvas**:
  - Authentic grid paper with customizable axis scale factors.
  - Interactive point plotting with coordinate readouts.
  - Automatic best-fit linear regression with slope calculation ($\text{Slope} = \frac{\Delta V}{\Delta I} = R$).

---

### Experiment 2: Meter Bridge (Unknown Resistance of a Wire)
- **Objective**: Determine the resistance of an unknown wire using a Wheatstone slide-wire bridge:
  $$X = \frac{100 - l}{l} \cdot R$$
- **Apparatus Elements**:
  - 100 cm constantan/manganin wire mounted on a calibrated meter scale.
  - Virtual Resistance Box with pullable brass plugs ($1\,\Omega, 2\,\Omega, 5\,\Omega, 10\,\Omega, \dots$).
  - Sliding contact Jockey with directional galvanometer deflection indicators.
  - Null point detection where galvanometer needle sits dead center ($0\,\mu\text{A}$).
  - End-error cancellation through gap interchange (left gap vs. right gap).

---

### Experiment 3: Verification of Laws of Combination of Resistances
- **Objective**: Verify series and parallel combination formulas using the meter bridge:
  $$R_s = R_1 + R_2 \quad \text{and} \quad \frac{1}{R_p} = \frac{1}{R_1} + \frac{1}{R_2}$$
- Evaluates individual unknown coils $R_1$ and $R_2$, then simulates balance length shifts when wired in series and parallel.
- Direct comparison between experimentally observed balance lengths and theoretical circuit predictions.

---

### Experiment 4: Galvanometer Figure of Merit & Meter Conversion
- **Objective**: Determine galvanometer resistance ($G$) and figure of merit ($k$) via the half-deflection method, then convert into an ammeter or voltmeter:
  $$G = \frac{R \cdot S}{R - S} \quad \text{and} \quad k = \frac{E}{(R + G)\,\theta}$$
- **Ammeter Conversion**: Calculation and virtual soldering of a low-resistance parallel shunt ($S = \frac{I_g G}{I - I_g}$).
- **Voltmeter Conversion**: Calculation and insertion of a high series multiplier resistance ($R = \frac{V}{I_g} - G$).

---

## 📊 Shared Components & Utilities

### 1. Interactive Graph Paper Canvas (`GraphPaperCanvas.tsx`)
- Standard mm-grid with 1 cm major lines and 2 mm minor lines.
- Zoom and pan controls.
- Plots experimental data points with error bars.
- Renders least-squares best-fit regression lines with slope and intercept readouts.

### 2. Lab Record Notebook Table (`LabNotebookTable.tsx` & `ChemistryNotebookTable.tsx`)
- Tabular record sheets matching the standard CBSE board practical practical notebook.
- Students record initial burette readings, final burette readings, concordant values, jockey balance positions, and meter deflections.
- All entries persist in local state across apparatus switching.

### 3. Oral Viva-Voce Accordion (`VivaAccordion.tsx`)
- Comprehensive bank of exam-oriented viva questions with model answers across all experiments (principle, precautions, sources of error, standard conversions).

---

## 🚀 Getting Started & Local Development

### Prerequisites
- [Node.js](https://nodejs.org/) v18.18.0 or later (v20+ recommended)
- `npm` v9 or later

### Installation
```bash
# 1. Clone the repository
git clone https://github.com/hdnanda/simulators.git
cd simulators

# 2. Install dependencies
npm install

# 3. Launch local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your web browser. Use the top-right toggle switch to toggle between the **🧪 Chemistry Lab** and **⚡ Physics Lab**.

### Production Build
```bash
# Compile and verify static routes and TypeScript types
npm run build

# Start production server
npm run start
```

---

## 🤖 Prompts for AI Code Review & Feedback

If you are feeding this codebase or README into an advanced LLM (e.g. Claude 3.7 Sonnet, GPT-4o, Gemini 1.5 Pro) for technical or pedagogical review, here are suggested high-yield evaluation prompts:

### Prompt 1: Pedagogical Realism & Exam Compliance Audit
> *"Review the chemical reactions in `src/components/chemistry/chemistryData.ts` against the NCERT Class XII Laboratory Manual. Are there any edge-case precipitates, color nuances, or temperature dependencies that could be made even more faithful to real bench experiments? Verify whether any observable text inadvertently gives away the identity of the cation, anion, or functional group."*

### Prompt 2: Circuit Engine Solver & Numerical Stability Review
> *"Inspect the MNA circuit solver in `src/lib/circuitEngine.ts`. Analyze its handling of ill-conditioned conductance matrices (e.g., ideal voltage sources in parallel, open circuits with floating nodes, zero-resistance loops). Propose improvements for numerical stability or performance optimizations for real-time slider dragging."*

### Prompt 3: UI/UX & Analog Instrument Fidelity
> *"Analyze the SVG components in `AnalogBurette.tsx`, `ChemicalTestTube.tsx`, `ScrewGauge.tsx`, and `AnalogMeter.tsx`. Suggest ways to enhance visual realism—such as liquid refraction, parallax depth, needle inertia/damping oscillations, and realistic optical distortion through glass walls."*

---

## 📄 License & Attribution

Developed for high school and pre-university science education.  
Conforms to CBSE, ISC, and State Board practical syllabus benchmarks.
