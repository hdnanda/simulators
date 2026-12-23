"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  EquationValidationResult,
  validateChemicalEquation,
} from "@/lib/equationEngine";
import { EquationQuestionItem } from "./saltEquationBank";
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Check,
  ChevronRight,
  Lock,
  RotateCcw,
  Shuffle,
  RefreshCw,
} from "lucide-react";

interface EquationCheckCardProps {
  observedQuestions: EquationQuestionItem[];
  vivaQuestions: EquationQuestionItem[];
  canAccessVivaMode: boolean; // True once unknown is verified or revealed
  sessionSeed: number;
}

const TOOLBAR_TOKENS: { label: string; insert: string; title: string }[] = [
  { label: "₂", insert: "₂", title: "Subscript 2" },
  { label: "₃", insert: "₃", title: "Subscript 3" },
  { label: "₄", insert: "₄", title: "Subscript 4" },
  { label: "₅", insert: "₅", title: "Subscript 5" },
  { label: "₆", insert: "₆", title: "Subscript 6" },
  { label: "⁺", insert: "⁺", title: "Charge +1" },
  { label: "⁻", insert: "⁻", title: "Charge -1" },
  { label: "²⁺", insert: "²⁺", title: "Charge +2" },
  { label: "³⁺", insert: "³⁺", title: "Charge +3" },
  { label: "²⁻", insert: "²⁻", title: "Charge -2" },
  { label: "⁴⁻", insert: "⁴⁻", title: "Charge -4" },
  { label: "→", insert: " → ", title: "Reaction arrow" },
  { label: "⇌", insert: " ⇌ ", title: "Reversible arrow" },
  { label: "↓", insert: "↓", title: "Precipitate" },
  { label: "↑", insert: "↑", title: "Gas evolved" },
  { label: "·", insert: "·", title: "Hydrate / adduct dot" },
];

export default function EquationCheckCard({
  observedQuestions,
  vivaQuestions,
  canAccessVivaMode,
  sessionSeed,
}: EquationCheckCardProps) {
  const [mode, setMode] = useState<"observed" | "viva">("observed");
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [equationInput, setEquationInput] = useState<string>("");
  const [validationResult, setValidationResult] = useState<EquationValidationResult>({
    status: "empty",
    message: "",
  });

  // React-only practice progress state
  const [attemptedKeys, setAttemptedKeys] = useState<Set<string>>(() => new Set());
  const [correctKeys, setCorrectKeys] = useState<Set<string>>(() => new Set());
  const [incorrectKeys, setIncorrectKeys] = useState<Set<string>>(() => new Set());
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(() => new Set());
  const [masteredKeys, setMasteredKeys] = useState<Set<string>>(() => new Set());
  const [showRevealedBox, setShowRevealedBox] = useState<boolean>(false);
  const [vivaShuffleNonce, setVivaShuffleNonce] = useState<number>(0);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const resetEquationPractice = () => {
    setSelectedKey("");
    setEquationInput("");
    setValidationResult({ status: "empty", message: "" });
    setAttemptedKeys(new Set());
    setCorrectKeys(new Set());
    setIncorrectKeys(new Set());
    setRevealedKeys(new Set());
    setMasteredKeys(new Set());
    setShowRevealedBox(false);
  };

  // Full reset when specimen sessionSeed changes
  useEffect(() => {
    setMode("observed");
    resetEquationPractice();
    setVivaShuffleNonce(0);
  }, [sessionSeed]);

  // Deterministic/shuffled ordering for Mode B Viva Practice when user clicks Shuffle
  const orderedVivaQuestions = useMemo(() => {
    if (vivaShuffleNonce === 0) return vivaQuestions;
    const copy = [...vivaQuestions];
    let s = vivaShuffleNonce * 2654435761 + sessionSeed;
    for (let i = copy.length - 1; i > 0; i--) {
      s = Math.imul(s ^ (s >>> 13), 1597334677);
      const j = Math.abs(s) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [vivaQuestions, vivaShuffleNonce, sessionSeed]);

  const activeQuestions = mode === "observed" ? observedQuestions : orderedVivaQuestions;

  // Keep selectedKey valid whenever available question list updates
  useEffect(() => {
    if (activeQuestions.length === 0) {
      setSelectedKey("");
      return;
    }
    if (!activeQuestions.some((q) => q.key === selectedKey)) {
      setSelectedKey(activeQuestions[0].key);
      setEquationInput("");
      setValidationResult({ status: "empty", message: "" });
      setShowRevealedBox(false);
    }
  }, [activeQuestions, selectedKey]);

  const selectedQuestion = useMemo(
    () => activeQuestions.find((q) => q.key === selectedKey) || activeQuestions[0] || null,
    [activeQuestions, selectedKey]
  );

  // Progress counters scoped to the current mode's question pool
  const activeKeySet = useMemo(
    () => new Set(activeQuestions.map((q) => q.key)),
    [activeQuestions]
  );
  const availableCount = activeQuestions.length;
  const attemptedCount = Array.from(attemptedKeys).filter((k) => activeKeySet.has(k)).length;
  const correctCount = Array.from(correctKeys).filter((k) => activeKeySet.has(k)).length;
  const incorrectCount = Array.from(incorrectKeys).filter((k) => activeKeySet.has(k)).length;
  const revealedCount = Array.from(revealedKeys).filter((k) => activeKeySet.has(k)).length;
  const masteredCount = Array.from(masteredKeys).filter((k) => activeKeySet.has(k)).length;

  const retryQueueKeys = useMemo(() => {
    return activeQuestions
      .map((q) => q.key)
      .filter((k) => incorrectKeys.has(k) || revealedKeys.has(k));
  }, [activeQuestions, incorrectKeys, revealedKeys]);

  const handleSelectQuestion = (nextKey: string) => {
    setSelectedKey(nextKey);
    setEquationInput("");
    setValidationResult({ status: "empty", message: "" });
    setShowRevealedBox(false);
  };

  const handleInsertSymbol = (token: string) => {
    const el = inputRef.current;
    if (!el) {
      setEquationInput((prev) => prev + token);
      return;
    }
    const start = el.selectionStart ?? equationInput.length;
    const end = el.selectionEnd ?? equationInput.length;
    const nextValue = equationInput.slice(0, start) + token + equationInput.slice(end);
    setEquationInput(nextValue);
    if (validationResult.status !== "empty") {
      setValidationResult({ status: "empty", message: "" });
    }
    const nextCursor = start + token.length;
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const handleCheckEquation = () => {
    if (!selectedQuestion || !equationInput.trim()) return;
    const result = validateChemicalEquation(
      equationInput,
      selectedQuestion.acceptedEquations
    );
    setValidationResult(result);

    if (result.status === "empty") return;

    const k = selectedQuestion.key;
    setAttemptedKeys((prev) => new Set(prev).add(k));

    if (result.status === "correct") {
      setCorrectKeys((prev) => new Set(prev).add(k));
      setIncorrectKeys((prev) => {
        const next = new Set(prev);
        next.delete(k);
        return next;
      });
      // Only mark mastered if NOT previously revealed via Stuck? Reveal
      if (!revealedKeys.has(k)) {
        setMasteredKeys((prev) => new Set(prev).add(k));
      }
    } else {
      setIncorrectKeys((prev) => new Set(prev).add(k));
    }
  };

  const handleRevealEquation = () => {
    if (!selectedQuestion) return;
    setRevealedKeys((prev) => new Set(prev).add(selectedQuestion.key));
    setShowRevealedBox(true);
  };

  const handleNextReaction = () => {
    if (activeQuestions.length === 0) return;
    const idx = activeQuestions.findIndex((q) => q.key === selectedQuestion?.key);
    const nextIdx = (idx + 1) % activeQuestions.length;
    handleSelectQuestion(activeQuestions[nextIdx].key);
  };

  const handleRetryIncorrect = () => {
    if (retryQueueKeys.length === 0) return;
    const currentPos = retryQueueKeys.indexOf(selectedQuestion?.key || "");
    const nextKey = retryQueueKeys[(currentPos + 1) % retryQueueKeys.length];
    handleSelectQuestion(nextKey);
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
        <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Verify Your Equations</span>
        </span>
        <span className="text-[10px] font-mono text-zinc-500">Viva Practice</span>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-900 rounded-xl text-[10px] font-mono">
        <button
          type="button"
          onClick={() => setMode("observed")}
          className={`py-1.5 px-2 rounded-lg transition text-center truncate ${
            mode === "observed"
              ? "bg-zinc-800 text-amber-300 font-bold shadow-sm"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          Observed Reactions ({observedQuestions.length})
        </button>

        <button
          type="button"
          disabled={!canAccessVivaMode}
          onClick={() => {
            if (canAccessVivaMode) setMode("viva");
          }}
          title={
            canAccessVivaMode
              ? "Practice all syllabus equations for this specimen"
              : "Verify or reveal the unknown salt above to unlock Complete Viva Practice"
          }
          className={`py-1.5 px-2 rounded-lg transition flex items-center justify-center gap-1 truncate ${
            !canAccessVivaMode
              ? "text-zinc-600 cursor-not-allowed"
              : mode === "viva"
              ? "bg-zinc-800 text-emerald-300 font-bold shadow-sm"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          {!canAccessVivaMode && <Lock className="w-3 h-3 flex-shrink-0" />}
          <span className="truncate">Complete Viva ({canAccessVivaMode ? vivaQuestions.length : "Locked"})</span>
        </button>
      </div>

      {/* Progress Indicator Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 text-[9px] font-mono text-center">
        <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-lg py-1 px-1">
          <div className="text-zinc-500">Avail</div>
          <div className="text-zinc-200 font-bold">{availableCount}</div>
        </div>
        <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-lg py-1 px-1">
          <div className="text-zinc-500">Tried</div>
          <div className="text-zinc-200 font-bold">{attemptedCount}</div>
        </div>
        <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-lg py-1 px-1">
          <div className="text-zinc-500">Correct</div>
          <div className="text-emerald-400 font-bold">{correctCount}</div>
        </div>
        <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-lg py-1 px-1">
          <div className="text-zinc-500">Wrong</div>
          <div className="text-rose-400 font-bold">{incorrectCount}</div>
        </div>
        <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-lg py-1 px-1">
          <div className="text-zinc-500">Reveal</div>
          <div className="text-amber-400 font-bold">{revealedCount}</div>
        </div>
        <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-lg py-1 px-1">
          <div className="text-zinc-500">Mastered</div>
          <div className="text-cyan-400 font-bold">{masteredCount}</div>
        </div>
      </div>

      {/* Empty State or Active Question UI */}
      {!selectedQuestion ? (
        <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl text-center font-mono text-xs text-zinc-500 italic">
          No reaction equations available yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Reaction Selector + Optional Shuffle in Viva */}
          <div className="flex items-center gap-1.5">
            <select
              value={selectedQuestion.key}
              onChange={(e) => handleSelectQuestion(e.target.value)}
              className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 focus:border-emerald-500 rounded-xl px-2.5 py-1.5 text-xs font-mono text-zinc-200 outline-none truncate"
            >
              {activeQuestions.map((q, idx) => {
                const tag = masteredKeys.has(q.key)
                  ? " ✓"
                  : revealedKeys.has(q.key)
                  ? " (R)"
                  : incorrectKeys.has(q.key)
                  ? " ✗"
                  : "";
                return (
                  <option key={q.key} value={q.key}>
                    {idx + 1}. {q.questionTitle}
                    {tag}
                  </option>
                );
              })}
            </select>
            {mode === "viva" && (
              <button
                type="button"
                onClick={() => setVivaShuffleNonce((n) => n + 1)}
                className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-zinc-200 transition"
                title="Randomize question order"
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Observable Phenomenon Box (Neutral) */}
          <div className="p-2.5 bg-zinc-900/70 border border-zinc-800/90 rounded-xl text-[11px] font-mono text-zinc-300 leading-relaxed">
            <span className="text-amber-400 font-semibold">Observed Phenomenon: </span>
            <span>{selectedQuestion.phenomenon}</span>
          </div>

          {/* Compact Insert-at-Cursor Chemical Notation Toolbar */}
          <div className="flex flex-wrap gap-1">
            {TOOLBAR_TOKENS.map((tok) => (
              <button
                key={tok.label}
                type="button"
                onMouseDown={(e) => e.preventDefault()} // Keep input selection intact
                onClick={() => handleInsertSymbol(tok.insert)}
                title={tok.title}
                className="px-2 py-0.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 rounded text-[11px] font-mono text-zinc-300 transition active:scale-95"
              >
                {tok.label}
              </button>
            ))}
          </div>

          {/* Freely Editable Equation Input & Actions */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCheckEquation();
            }}
            className="space-y-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={equationInput}
              onChange={(e) => {
                setEquationInput(e.target.value);
                if (validationResult.status !== "empty") {
                  setValidationResult({ status: "empty", message: "" });
                }
              }}
              placeholder="Write balanced molecular or net ionic equation..."
              className="w-full bg-zinc-900 border border-zinc-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 outline-none transition"
            />

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={!equationInput.trim()}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-1.5 ${
                  equationInput.trim()
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 active:scale-95"
                    : "bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed"
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>Check Equation</span>
              </button>

              <button
                type="button"
                onClick={handleNextReaction}
                className="py-2 px-3 rounded-xl text-xs font-mono bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 flex items-center gap-1 transition active:scale-95"
              >
                <span>Next Reaction</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          {/* Validation Feedback Area */}
          {validationResult.status !== "empty" && (
            <div
              className={`p-2.5 rounded-xl border text-xs font-mono transition-all flex items-start gap-2 ${
                validationResult.status === "correct"
                  ? "bg-emerald-950/50 border-emerald-500/60 text-emerald-200"
                  : validationResult.status === "unbalanced" ||
                    validationResult.status === "charge_imbalance" ||
                    validationResult.status === "syntax_error"
                  ? "bg-amber-950/40 border-amber-500/60 text-amber-200"
                  : "bg-rose-950/40 border-rose-500/60 text-rose-200"
              }`}
            >
              {validationResult.status === "correct" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
              ) : validationResult.status === "incorrect" ? (
                <XCircle className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1 leading-relaxed">{validationResult.message}</div>
            </div>
          )}

          {/* Reveal Equation + Retry Incorrect / Reset Practice Footer */}
          <div className="pt-1.5 border-t border-zinc-800/60 space-y-2 text-[10px] font-mono">
            <div className="flex items-center justify-between flex-wrap gap-2">
              {!showRevealedBox ? (
                <button
                  type="button"
                  onClick={handleRevealEquation}
                  className="text-zinc-500 hover:text-amber-400 underline transition"
                >
                  Stuck? Reveal correct equation.
                </button>
              ) : (
                <span className="text-amber-400 font-semibold">Revealed Equation:</span>
              )}

              <div className="flex items-center gap-2 ml-auto">
                {retryQueueKeys.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRetryIncorrect}
                    className="text-amber-300 hover:text-amber-200 flex items-center gap-1 transition"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry Incorrect Equations ({retryQueueKeys.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetEquationPractice}
                  className="text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition"
                  title="Clear equation practice attempts without resetting the unknown salt"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Equation Practice</span>
                </button>
              </div>
            </div>

            {showRevealedBox && (
              <div className="p-2.5 bg-zinc-900 border border-zinc-700 rounded-xl w-full text-zinc-300 space-y-1.5">
                <div className="flex items-center justify-between text-amber-400 font-bold">
                  <span>Balanced Equations</span>
                  <button
                    type="button"
                    onClick={() => setShowRevealedBox(false)}
                    className="text-[9px] text-zinc-400 hover:text-zinc-200"
                  >
                    Hide
                  </button>
                </div>
                <div>
                  <span className="text-zinc-400">Molecular: </span>
                  <span className="text-white font-semibold">
                    {selectedQuestion.molecularEquation}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400">Net Ionic: </span>
                  <span className="text-emerald-300 font-semibold">
                    {selectedQuestion.netIonicEquation}
                  </span>
                </div>
                {selectedQuestion.acceptedAlternatives.length > 0 && (
                  <div className="pt-1 border-t border-zinc-800 space-y-0.5 text-[10px]">
                    <div className="text-zinc-400">Accepted Alternatives:</div>
                    {selectedQuestion.acceptedAlternatives.map((alt, idx) => (
                      <div key={idx} className="text-cyan-300">
                        • {alt}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer reset link even when Mode A has 0 questions yet */}
      {!selectedQuestion && (attemptedCount > 0 || revealedCount > 0) && (
        <div className="flex justify-end pt-1 border-t border-zinc-800/60 text-[10px] font-mono">
          <button
            type="button"
            onClick={resetEquationPractice}
            className="text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Equation Practice</span>
          </button>
        </div>
      )}
    </div>
  );
}
