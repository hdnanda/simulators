"use client";

import React, { useState } from "react";
import { HelpCircle, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { ExperimentId, VivaQuestion } from "@/types/physics";

interface VivaAccordionProps {
  experimentId: ExperimentId;
}

export default function VivaAccordion({ experimentId }: VivaAccordionProps) {
  const vivaData: Partial<Record<ExperimentId, VivaQuestion[]>> = {
    exp1_resistivity: [
      {
        question: "Q1. What is the fundamental condition for Ohm's Law to hold true?",
        answer:
          "Temperature and all other physical conditions (strain, pressure) of the conductor must remain strictly constant.",
      },
      {
        question: "Q2. Why is an ammeter always connected in series and a voltmeter in parallel?",
        answer:
          "An ideal ammeter has zero resistance so all branch current passes through it; an ideal voltmeter has infinite resistance so it draws negligible current from the circuit.",
      },
      {
        question: "Q3. What is the physical significance of the slope of a V–I graph?",
        answer:
          "The slope (ΔV / ΔI) directly represents the electrical resistance R of the given wire in Ohms.",
      },
      {
        question: "Q4. Why does resistivity depend on material and temperature, but NOT on length or area?",
        answer:
          "Resistivity ρ = m / (n · e² · τ) is an intrinsic microscopic property of the material, governed by free electron density (n) and relaxation time (τ).",
      },
      {
        question: "Q5. Why is Constantan or Nichrome preferred over Copper for standard resistance coils?",
        answer:
          "They possess high resistivity and a very low temperature coefficient of resistance (resistance does not vary much with heat).",
      },
      {
        question: "Q6. What is backlash error in a screw gauge and how is it avoided?",
        answer:
          "Play between screw threads due to wear; avoided by rotating the thimble continuously in only one direction while setting readings.",
      },
    ],
    exp2_meter_bridge: [
      {
        question: "Q1. On what principle does a meter bridge work?",
        answer:
          "Wheatstone's bridge principle of balanced potentials: P / Q = R / S when galvanometer deflection is zero.",
      },
      {
        question: "Q2. Why is the meter bridge most sensitive when the null point is near 50 cm?",
        answer:
          "Because all four arms of the Wheatstone bridge then have nearly equal resistance, producing maximum galvanometer deflection for a slight unbalance.",
      },
      {
        question: "Q3. Why should you never slide the jockey along the meter wire?",
        answer:
          "Sliding scrapes the wire, making its cross-sectional area non-uniform and introducing systemic errors.",
      },
      {
        question: "Q4. What is 'end correction' in a meter bridge?",
        answer:
          "Error caused by finite contact resistance at the soldering points and brass strips where the wire terminates.",
      },
      {
        question: "Q5. Why are thick copper strips used in a meter bridge?",
        answer:
          "To provide negligible resistance between gaps so that only the resistances under test are measured.",
      },
      {
        question: "Q6. What happens if the battery and galvanometer are interchanged in a balanced bridge?",
        answer:
          "The balance condition remains unaffected; the null point stays exactly the same (conjugate arms property).",
      },
    ],
    exp3_series_parallel: [
      {
        question: "Q1. What happens to equivalent resistance in series and in parallel combinations?",
        answer:
          "In series, equivalent resistance increases (R_s > max(R₁, R₂)); in parallel, equivalent resistance decreases (R_p < min(R₁, R₂)).",
      },
      {
        question: "Q2. Why are household appliances connected in parallel and not in series?",
        answer:
          "To provide full mains voltage to each appliance independently, and ensure turning off one device does not break the circuit for others.",
      },
      {
        question: "Q3. Can a meter bridge measure very low resistances (e.g. 0.001 Ω)?",
        answer:
          "No, because the resistance of the connecting copper strips and end leads becomes comparable to the measured value.",
      },
      {
        question: "Q4. Why must the galvanometer be shunted with high resistance during initial null hunting?",
        answer:
          "To prevent damage to the delicate coil and needle from heavy deflections when the bridge is far off balance.",
      },
      {
        question: "Q5. If two wires of equal length and same material have radii in ratio 1:2, what is their resistance ratio?",
        answer:
          "Resistance is inversely proportional to area (r²), so the resistance ratio is 4:1.",
      },
      {
        question: "Q6. How does heating of the wire affect the verified series/parallel result?",
        answer:
          "Prolonged current increases temperature, slightly increasing metallic resistance and introducing discrepancy between measured and theoretical values.",
      },
    ],
    exp4_galvanometer: [
      {
        question: "Q1. What is the 'Figure of Merit' (k) of a galvanometer?",
        answer:
          "The current required to produce a deflection of one scale division on the galvanometer (k = I / θ in A/division).",
      },
      {
        question: "Q2. Why is the method called the 'Half-Deflection Method'?",
        answer:
          "Because a shunt S is adjusted until the galvanometer deflection drops to exactly half of its initial full-scale value θ (i.e. θ / 2).",
      },
      {
        question: "Q3. Why must a very high resistance R (several thousand Ohms) be placed in series?",
        answer:
          "To limit current within the microampere range so the needle stays on scale and the coil is protected from burning.",
      },
      {
        question: "Q4. Why is G ≈ S in the half-deflection equation G = R·S / (R − S)?",
        answer:
          "Because R is in thousands of Ohms while S is small, making (R − S) ≈ R, which simplifies the formula to G ≈ S.",
      },
      {
        question: "Q5. How can this moving coil galvanometer be converted into a voltmeter?",
        answer:
          "By connecting a suitable high resistance in series with the galvanometer coil (R_series = V / I_g − G).",
      },
      {
        question: "Q6. How can this galvanometer be converted into an ammeter?",
        answer:
          "By connecting a low resistance (shunt S) in parallel with the galvanometer coil (S = (I_g · G) / (I − I_g)).",
      },
    ],
  };

  const questions = vivaData[experimentId] || [];
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-md w-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
            Likely Viva Voce Questions (Examiner Rubric)
          </span>
        </div>
        <span className="text-[10px] font-mono text-zinc-500">
          CBSE / ISC Board Exam Prep
        </span>
      </div>

      <div className="space-y-2">
        {questions.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="border border-zinc-800 rounded-lg overflow-hidden bg-zinc-950/60 transition"
            >
              <button
                type="button"
                onClick={() => toggle(idx)}
                className="w-full text-left p-3 flex items-center justify-between gap-3 text-xs font-medium text-zinc-200 hover:text-white hover:bg-zinc-800/40 transition"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                  <span>{item.question}</span>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="p-3 pt-1 border-t border-zinc-800/80 bg-zinc-900/40 text-xs text-amber-300 font-sans leading-relaxed">
                  <div className="pl-5 border-l-2 border-amber-500/60">
                    {item.answer}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
