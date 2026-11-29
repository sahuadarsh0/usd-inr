import React from 'react';
import { formatINR, formatUSD } from '../utils/currency';

export interface HistoryEntry {
  id: string;
  expression: string;
  usd: number;
  inr: number;
  rate: number;
  timestamp: number;
}

interface RecentTapeProps {
  open: boolean;
  entries: HistoryEntry[];
  onSelect: (entry: HistoryEntry) => void;
  onClearHistory: () => void;
  onClose: () => void;
}

export const RecentTape: React.FC<RecentTapeProps> = ({
  open,
  entries,
  onSelect,
  onClearHistory,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Recent conversions"
      onClick={onClose}
    >
      <div className="sheet-card sheet-history" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <span className="sheet-title">History</span>
          <div className="sheet-actions">
            {entries.length > 0 && (
              <button
                type="button"
                className="icon-btn"
                onClick={onClearHistory}
                aria-label="Clear history"
                title="Clear"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {entries.length === 0 ? (
          <p className="tape-empty">Press = to save calculations</p>
        ) : (
          <ul className="tape-list">
            {entries.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  className="tape-item"
                  onClick={() => {
                    onSelect(entry);
                    onClose();
                  }}
                >
                  <div className="tape-left">
                    <span className="tape-expr">{entry.expression}</span>
                    <span className="tape-usd">{formatUSD(entry.usd)}</span>
                  </div>
                  <div className="tape-right">
                    <span className="tape-inr">{formatINR(entry.inr)}</span>
                    <span className="tape-rate">@{entry.rate.toFixed(2)}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
