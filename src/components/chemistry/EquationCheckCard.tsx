'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Scale,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Info,
  Check,
  ChevronRight,
  Eye,
  SkipForward,
} from 'lucide-react';
import {
  gradeEquation,
  parseEquation,
  formatSpecies,
  GradeResult,
  ParsedEquation,
} from '@/lib/equationEngine';
import { REACTION_BANK, CHEMISTRY_REGISTRY, ReactionEntry } from './reactionBank';

interface EquationCheckCardProps {
  section: 'salt' | 'redox' | 'organic';
  unlockedId?: string | null;
}

export default function EquationCheckCard({
  section,
  unlockedId = null,
}: EquationCheckCardProps) {
  const [mode, setMode] = useState<'free' | 'practice'>('free');
  const [inputText, setInputText] = useState<string>('');
  const [result, setResult] = useState<GradeResult | null>(null);
  const [nearMissCount, setNearMissCount] = useState<number>(0);
  const [showModelEquation, setShowModelEquation] = useState<boolean>(false);

  // Practice Mode Queue State
  const [practiceIndex, setPracticeIndex] = useState<number>(0);
  const [practiceAttemptCount, setPracticeAttemptCount] = useState<number>(0);
  const [practiceShowModel, setPracticeShowModel] = useState<boolean>(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Filter bank for this section
  const bankForSection = useMemo(() => {
    return REACTION_BANK.filter((e) => e.section === section);
  }, [section]);

  // Practice mode queue based on unlocked sample ID
  const practiceQueue: ReactionEntry[] = useMemo(() => {
    if (!unlockedId) return [];
    return bankForSection.filter((e) => e.appliesTo && e.appliesTo.includes(unlockedId));
  }, [bankForSection, unlockedId]);

  const currentPracticeEntry: ReactionEntry | undefined = practiceQueue[practiceIndex];

  // Restore draft from sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(`eqCheck.draft.${section}`);
        if (saved !== null) {
          setInputText(saved);
        }
      } catch {
        // ignore storage errors
      }
    }
  }, [section]);

  // Save draft to sessionStorage
  const handleInputChange = (text: string) => {
    setInputText(text);
    if (result) {
      setResult(null);
      setShowModelEquation(false);
    }
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(`eqCheck.draft.${section}`, text);
      } catch {
        // ignore
      }
    }
  };

  // Reset practice index and state when unlockedId changes
  useEffect(() => {
    setPracticeIndex(0);
    setPracticeAttemptCount(0);
    setPracticeShowModel(false);
    if (!unlockedId) {
      setMode('free');
    }
  }, [unlockedId]);

  // Handle caret symbol palette insertion
  const handleInsertSymbol = (symbol: string) => {
    const el = textareaRef.current;
    if (!el) {
      handleInputChange(inputText + symbol);
      return;
    }

    const start = el.selectionStart ?? inputText.length;
    const end = el.selectionEnd ?? inputText.length;
    const newText = inputText.substring(0, start) + symbol + inputText.substring(end);
    handleInputChange(newText);

    // Restore caret position after insertion
    setTimeout(() => {
      el.focus();
      const nextPos = start + symbol.length;
      el.setSelectionRange(nextPos, nextPos);
    }, 0);
  };

  // Submit check
  const handleCheck = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    if (mode === 'practice' && currentPracticeEntry) {
      const grade = gradeEquation(trimmed, bankForSection, CHEMISTRY_REGISTRY, {
        onlyEntryIds: [currentPracticeEntry.id],
      });
      setResult(grade);
      setPracticeAttemptCount((prev) => prev + 1);
    } else {
      const grade = gradeEquation(trimmed, bankForSection, CHEMISTRY_REGISTRY);
      setResult(grade);

      if (grade.status === 'near-miss') {
        setNearMissCount((prev) => prev + 1);
      } else {
        setNearMissCount(0);
      }
    }
  };

  // Practice Next
  const handlePracticeNext = () => {
    if (practiceIndex < practiceQueue.length - 1) {
      setPracticeIndex((prev) => prev + 1);
      setInputText('');
      setResult(null);
      setPracticeAttemptCount(0);
      setPracticeShowModel(false);
    }
  };

  // Practice Skip
  const handlePracticeSkip = () => {
    if (practiceIndex < practiceQueue.length - 1) {
      setPracticeIndex((prev) => prev + 1);
    } else {
      setPracticeIndex(0);
    }
    setInputText('');
    setResult(null);
    setPracticeAttemptCount(0);
    setPracticeShowModel(false);
  };

  // Render a parsed equation formatted with <sub> and <sup>
  const renderFormattedEquation = (parsed: ParsedEquation) => {
    return (
      <span className="font-mono text-xs text-zinc-200 inline-flex items-center flex-wrap gap-1">
        {parsed.reactants.map((sp, idx) => {
          const formatted = formatSpecies(sp);
          return (
            <React.Fragment key={`r-${idx}`}>
              {idx > 0 && <span className="text-zinc-500 font-bold">+</span>}
              <span>
                {formatted.parts.map((p, pIdx) =>
                  p.t === 'sub' ? (
                    <sub key={pIdx} className="text-[9px] text-zinc-400">
                      {p.v}
                    </sub>
                  ) : p.t === 'sup' ? (
                    <sup key={pIdx} className="text-[9px] text-emerald-400">
                      {p.v}
                    </sup>
                  ) : (
                    <span key={pIdx}>{p.v}</span>
                  )
                )}
              </span>
            </React.Fragment>
          );
        })}
        <span className="text-emerald-400 font-bold px-0.5">
          {parsed.reversible ? '⇌' : '→'}
        </span>
        {parsed.products.map((sp, idx) => {
          const formatted = formatSpecies(sp);
          return (
            <React.Fragment key={`p-${idx}`}>
              {idx > 0 && <span className="text-zinc-500 font-bold">+</span>}
              <span>
                {formatted.parts.map((p, pIdx) =>
                  p.t === 'sub' ? (
                    <sub key={pIdx} className="text-[9px] text-zinc-400">
                      {p.v}
                    </sub>
                  ) : p.t === 'sup' ? (
                    <sup key={pIdx} className="text-[9px] text-emerald-400">
                      {p.v}
                    </sup>
                  ) : (
                    <span key={pIdx}>{p.v}</span>
                  )
                )}
              </span>
            </React.Fragment>
          );
        })}
      </span>
    );
  };

  // Helper to render model equation string
  const renderModelString = (formStr: string) => {
    const parse = parseEquation(formStr, CHEMISTRY_REGISTRY);
    if (parse.ok) {
      return renderFormattedEquation(parse.eq);
    }
    return <span className="font-mono text-xs text-zinc-300">{formStr}</span>;
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
      {/* ── HEADER ROW ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
        <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
          <Scale className="w-4 h-4 text-emerald-400" />
          <span>Check Your Equation</span>
        </span>
        <span className="text-[10px] font-mono text-zinc-500">Self-Check</span>
      </div>

      {/* ── SEGMENTED CONTROL (PRACTICE MODE) ───────────────────────────── */}
      {unlockedId && (
        <div className="flex items-center gap-1 p-0.5 bg-zinc-900/90 border border-zinc-800 rounded-xl text-[10px] font-mono">
          <button
            type="button"
            onClick={() => {
              setMode('free');
              setResult(null);
            }}
            className={`flex-1 py-1 text-center rounded-lg transition ${
              mode === 'free'
                ? 'bg-zinc-800 text-white font-bold shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Free Check
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('practice');
              setResult(null);
            }}
            className={`flex-1 py-1 text-center rounded-lg transition ${
              mode === 'practice'
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Practice My Tests ({practiceQueue.length})
          </button>
        </div>
      )}

      {/* ── BODY DESCRIPTION / PRACTICE PROMPT ──────────────────────────── */}
      {mode === 'free' ? (
        <p className="text-[11px] font-mono text-zinc-400">
          Write a balanced equation for a reaction you observed. Ionic or molecular forms are both accepted.
        </p>
      ) : practiceQueue.length > 0 && currentPracticeEntry ? (
        <div className="p-2.5 bg-zinc-900/80 border border-zinc-800 rounded-xl space-y-1 font-mono text-xs">
          <div className="flex items-center justify-between text-[10px] text-emerald-400 font-bold">
            <span>
              Test {practiceIndex + 1} of {practiceQueue.length}
            </span>
            <span className="text-zinc-500">Practice Mode</span>
          </div>
          <div className="text-zinc-200 font-semibold">
            {currentPracticeEntry.title}
          </div>
          {currentPracticeEntry.conditions && (
            <div className="text-[11px] text-zinc-400">
              Conditions: <span className="text-zinc-300">{currentPracticeEntry.conditions}</span>
            </div>
          )}
        </div>
      ) : (
        <p className="text-[11px] font-mono text-amber-400/80">
          No practice reactions are mapped to this sample yet.
        </p>
      )}

      {/* ── TEXTAREA INPUT ─────────────────────────────────────────────── */}
      <div className="space-y-1.5">
        <label htmlFor={`eq-input-${section}`} className="sr-only">
          Chemical Equation Input
        </label>
        <textarea
          id={`eq-input-${section}`}
          ref={textareaRef}
          rows={2}
          value={inputText}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleCheck();
            }
          }}
          placeholder="e.g. Cu2+ + 2OH- -> Cu(OH)2↓"
          className="w-full bg-zinc-900 border border-zinc-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 outline-none transition resize-none leading-relaxed"
        />

        {/* ── SYMBOL PALETTE ROW ────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-1 flex-wrap pt-0.5">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[10px] font-mono text-zinc-500 mr-1 hidden sm:inline">
              Insert:
            </span>
            {['→', '⇌', '↓', '↑', '⁺', '⁻'].map((sym) => (
              <button
                key={sym}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleInsertSymbol(sym)}
                className="px-2 py-0.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 hover:border-zinc-700 rounded-md text-xs font-mono transition"
                title={`Insert ${sym}`}
              >
                {sym}
              </button>
            ))}
          </div>

          {/* Action Button(s) */}
          <div className="flex items-center gap-1.5 ml-auto">
            {mode === 'practice' && practiceQueue.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handlePracticeSkip}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-mono text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition flex items-center gap-1"
                >
                  <SkipForward className="w-3 h-3" />
                  <span>Skip</span>
                </button>
                {result?.status === 'correct' && (
                  <button
                    type="button"
                    onClick={handlePracticeNext}
                    className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition flex items-center gap-1 shadow-md shadow-emerald-950/40"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={handleCheck}
              disabled={!inputText.trim()}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center gap-1.5 ${
                inputText.trim()
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 active:scale-95'
                  : 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>Check</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── FEEDBACK AREA ──────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {result && (
          <motion.div
            key={result.status + (result.matchedEntryId || '') + nearMissCount}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            aria-live="polite"
            className="space-y-2 pt-1"
          >
            {/* Echo: "As I read it" */}
            {result.parsed && (
              <div className="p-2.5 bg-zinc-900/60 border border-zinc-800 rounded-xl space-y-1">
                <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider font-semibold">
                  As I read it:
                </div>
                <div className="pt-0.5">{renderFormattedEquation(result.parsed)}</div>
              </div>
            )}

            {/* Status Feedback Banner */}
            <div
              className={`p-3 rounded-xl border text-xs font-mono transition-all flex items-start gap-2.5 ${
                result.status === 'correct'
                  ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                  : result.status === 'near-miss'
                  ? 'bg-amber-950/40 border-amber-500/60 text-amber-200'
                  : result.status === 'balanced-unrecognised'
                  ? 'bg-zinc-900/90 border-zinc-700/60 text-zinc-300'
                  : 'bg-rose-950/40 border-rose-500/60 text-rose-200'
              }`}
            >
              {result.status === 'correct' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
              ) : result.status === 'near-miss' ? (
                <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
              ) : result.status === 'balanced-unrecognised' ? (
                <Info className="w-4 h-4 text-sky-400 mt-0.5 flex-shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
              )}

              <div className="flex-1 space-y-1 leading-relaxed">
                {result.lines.map((line, lIdx) => (
                  <div
                    key={lIdx}
                    className={
                      line.tone === 'info'
                        ? 'text-zinc-400 text-[11px]'
                        : line.tone === 'warn'
                        ? 'text-amber-200'
                        : line.tone === 'error'
                        ? 'text-rose-200'
                        : 'text-emerald-200'
                    }
                  >
                    {line.text}
                  </div>
                ))}
              </div>
            </div>

            {/* Reveal Model Equation for Near Miss (after ≥ 2 attempts) */}
            {mode === 'free' && result.status === 'near-miss' && nearMissCount >= 2 && result.nearEntryId && (
              <div className="pt-0.5">
                {!showModelEquation ? (
                  <button
                    type="button"
                    onClick={() => setShowModelEquation(true)}
                    className="text-[10px] font-mono text-amber-400 hover:text-amber-300 underline flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Stuck? Show model equation for this test</span>
                  </button>
                ) : (
                  <div className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-1 text-xs font-mono">
                    <div className="text-[10px] text-zinc-500 font-bold uppercase">
                      Model Equation:
                    </div>
                    <div>
                      {(() => {
                        const ent = bankForSection.find((e) => e.id === result.nearEntryId);
                        return ent ? renderModelString(ent.forms[0]) : null;
                      })()}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Practice Mode Model Equation (after ≥ 1 attempt) */}
            {mode === 'practice' && currentPracticeEntry && practiceAttemptCount >= 1 && result.status !== 'correct' && (
              <div className="pt-0.5">
                {!practiceShowModel ? (
                  <button
                    type="button"
                    onClick={() => setPracticeShowModel(true)}
                    className="text-[10px] font-mono text-amber-400 hover:text-amber-300 underline flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Show model equation</span>
                  </button>
                ) : (
                  <div className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-1 text-xs font-mono">
                    <div className="text-[10px] text-zinc-500 font-bold uppercase">
                      Model Equation:
                    </div>
                    <div>{renderModelString(currentPracticeEntry.forms[0])}</div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
