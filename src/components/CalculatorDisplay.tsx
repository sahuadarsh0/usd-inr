import React, { useEffect, useRef, useState } from 'react';
import type { EvalResult } from '../utils/calculator';
import { formatIndianCompact, formatINR, formatUSD } from '../utils/currency';

interface CalculatorDisplayProps {
  expression: string;
  evalResult: EvalResult;
  rate: number;
  isTouch: boolean;
  osKeyboardEnabled: boolean;
  onToggleOsKeyboard: () => void;
  onChangeExpression: (next: string) => void;
  onCommit: () => void;
  onClear: () => void;
  onQuickPreset: (val: string) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

const QUICK_PRESETS = ['10', '50', '100', '500'];

const CopyIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const CheckIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const CalculatorDisplay: React.FC<CalculatorDisplayProps> = ({
  expression,
  evalResult,
  rate,
  isTouch,
  osKeyboardEnabled,
  onToggleOsKeyboard,
  onChangeExpression,
  onCommit,
  onClear,
  onQuickPreset,
  inputRef,
}) => {
  const [copiedTarget, setCopiedTarget] = useState<'inr' | 'usd' | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const usdAmount = evalResult.value ?? 0;
  const inrAmount = usdAmount * rate;
  const formattedInr = evalResult.error ? '—' : formatINR(inrAmount);
  const compactInr = evalResult.error ? null : formatIndianCompact(inrAmount);

  const handleCopy = async (target: 'inr' | 'usd') => {
    if (evalResult.value === null || evalResult.error) return;
    const text = target === 'inr' ? inrAmount.toFixed(2) : usdAmount.toFixed(2);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedTarget(null), 1400);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      onCommit();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      onClear();
      return;
    }
    if (
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !/[0-9.+\-*/×÷%()]/.test(e.key)
    ) {
      e.preventDefault();
    }
  };

  const exprLen = expression.length;
  const exprSizeClass = exprLen > 17 ? 'expr-sm' : exprLen > 11 ? 'expr-md' : '';
  const inrLen = formattedInr.length;
  const inrSizeClass = inrLen > 15 ? 'inr-sm' : inrLen > 12 ? 'inr-md' : '';

  return (
    <section className="converter-card" aria-label="USD to INR calculator">
      {/* USD Input */}
      <div className="pane pane-usd">
        <div className="pane-header">
          <span className="currency-badge" aria-label="US Dollar">
            <span className="code-dot" aria-hidden="true">$</span>
            <span>USD</span>
          </span>

          <div className="pane-tools">
            {isTouch && (
              <button
                type="button"
                className={`symbol-btn ${osKeyboardEnabled ? 'active' : ''}`}
                onClick={() => {
                  onToggleOsKeyboard();
                  window.setTimeout(() => inputRef.current?.focus(), 20);
                }}
                aria-label="Toggle phone keyboard"
                aria-pressed={osKeyboardEnabled}
                title="Keyboard"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10" />
                </svg>
              </button>
            )}
            {evalResult.value !== null && !evalResult.error && (
              <button
                type="button"
                className={`symbol-btn ${copiedTarget === 'usd' ? 'copied' : ''}`}
                onClick={() => handleCopy('usd')}
                aria-label="Copy USD amount"
                title="Copy USD"
              >
                {copiedTarget === 'usd' ? <CheckIcon /> : <CopyIcon />}
              </button>
            )}
            {expression && (
              <button
                type="button"
                className="symbol-btn"
                onClick={onClear}
                aria-label="Clear"
                title="Clear"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        <div className="usd-input-row">
          <span className="usd-prefix" aria-hidden="true">$</span>
          <input
            ref={inputRef}
            id="usd-calculator-input"
            type="text"
            inputMode={isTouch ? (osKeyboardEnabled ? 'decimal' : 'none') : 'decimal'}
            pattern="[0-9.+\-*/×÷%()]*"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="USD amount or expression"
            className={`usd-input ${exprSizeClass}`}
            placeholder="0"
            value={expression}
            onChange={(e) => onChangeExpression(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>

        <div className="usd-subrow">
          {evalResult.error ? (
            <span className="eval-error" role="status">{evalResult.error}</span>
          ) : evalResult.hasOperators && evalResult.value !== null ? (
            <div className="eval-preview">
              <span className="eval-eq">=</span>
              <span className="eval-amount">{formatUSD(usdAmount)}</span>
            </div>
          ) : !expression ? (
            <div className="preset-row" aria-label="Quick amounts">
              {QUICK_PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className="preset-chip"
                  onClick={() => onQuickPreset(amt)}
                >
                  ${amt}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* INR Output */}
      <div className="pane pane-inr">
        <div className="pane-header">
          <span className="currency-badge badge-inr" aria-label="Indian Rupee">
            <span className="code-dot dot-in" aria-hidden="true">₹</span>
            <span>INR</span>
          </span>

          <div className="pane-tools">
            {compactInr && <span className="compact-scale">{compactInr}</span>}
            <button
              type="button"
              className={`symbol-btn ${copiedTarget === 'inr' ? 'copied' : ''}`}
              onClick={() => handleCopy('inr')}
              disabled={evalResult.value === null || Boolean(evalResult.error)}
              aria-label="Copy INR amount"
              title="Copy INR"
            >
              {copiedTarget === 'inr' ? <CheckIcon /> : <CopyIcon />}
            </button>
          </div>
        </div>

        <button
          type="button"
          className="inr-tap-area"
          onClick={() => handleCopy('inr')}
          disabled={evalResult.value === null || Boolean(evalResult.error)}
          aria-label={`Converted INR amount ${formattedInr}. Tap to copy`}
        >
          <output htmlFor="usd-calculator-input" className={`inr-value ${inrSizeClass}`}>
            {formattedInr}
          </output>
        </button>
      </div>
    </section>
  );
};
