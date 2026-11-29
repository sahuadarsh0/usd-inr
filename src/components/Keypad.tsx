import React from 'react';

export type KeyAction =
  | { kind: 'char'; value: string; label: string; ariaLabel?: string; variant?: 'num' | 'op' | 'fn' }
  | { kind: 'clear'; label: string; ariaLabel: string; variant: 'fn' }
  | { kind: 'backspace'; label: string; ariaLabel: string; variant: 'fn' }
  | { kind: 'equals'; label: string; ariaLabel: string; variant: 'eq' };

const KEYS: KeyAction[] = [
  { kind: 'clear', label: 'C', ariaLabel: 'Clear all', variant: 'fn' },
  { kind: 'backspace', label: '⌫', ariaLabel: 'Backspace', variant: 'fn' },
  { kind: 'char', value: '%', label: '%', ariaLabel: 'Percent', variant: 'op' },
  { kind: 'char', value: '÷', label: '÷', ariaLabel: 'Divide', variant: 'op' },

  { kind: 'char', value: '7', label: '7', variant: 'num' },
  { kind: 'char', value: '8', label: '8', variant: 'num' },
  { kind: 'char', value: '9', label: '9', variant: 'num' },
  { kind: 'char', value: '×', label: '×', ariaLabel: 'Multiply', variant: 'op' },

  { kind: 'char', value: '4', label: '4', variant: 'num' },
  { kind: 'char', value: '5', label: '5', variant: 'num' },
  { kind: 'char', value: '6', label: '6', variant: 'num' },
  { kind: 'char', value: '-', label: '−', ariaLabel: 'Subtract', variant: 'op' },

  { kind: 'char', value: '1', label: '1', variant: 'num' },
  { kind: 'char', value: '2', label: '2', variant: 'num' },
  { kind: 'char', value: '3', label: '3', variant: 'num' },
  { kind: 'char', value: '+', label: '+', ariaLabel: 'Add', variant: 'op' },

  { kind: 'char', value: '00', label: '00', ariaLabel: 'Double zero', variant: 'num' },
  { kind: 'char', value: '0', label: '0', variant: 'num' },
  { kind: 'char', value: '.', label: '.', ariaLabel: 'Decimal point', variant: 'num' },
  { kind: 'equals', label: '=', ariaLabel: 'Calculate and save', variant: 'eq' },
];

interface KeypadProps {
  onKey: (action: KeyAction) => void;
}

export const Keypad: React.FC<KeypadProps> = ({ onKey }) => {
  return (
    <section className="keypad-grid" aria-label="Calculator keypad">
      {KEYS.map((key) => (
        <button
          key={key.label}
          type="button"
          className={`calc-key key-${key.variant ?? 'num'}`}
          aria-label={key.ariaLabel ?? key.label}
          onMouseDown={(e) => {
            // Keep focus steady on input without jarring mobile keyboard bounce
            e.preventDefault();
          }}
          onClick={() => onKey(key)}
        >
          {key.kind === 'backspace' ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
              <line x1="18" y1="9" x2="12" y2="15" />
              <line x1="12" y1="9" x2="18" y2="15" />
            </svg>
          ) : (
            key.label
          )}
        </button>
      ))}
    </section>
  );
};
