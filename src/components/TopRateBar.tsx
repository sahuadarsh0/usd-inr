import React from 'react';
import type { ExchangeRateState } from '../utils/currency';
import { formatRelativeAge } from '../utils/currency';
import type { MobileOS } from '../utils/platform';

interface TopRateBarProps {
  rateState: ExchangeRateState;
  isRefreshing: boolean;
  isOnline: boolean;
  theme: 'light' | 'dark';
  mobileOS: MobileOS;
  isStandalone: boolean;
  showInstallTrigger: boolean;
  historyCount: number;
  historyOpen: boolean;
  salaryMode: boolean;
  onRefresh: () => void;
  onToggleTheme: () => void;
  onToggleHistory: () => void;
  onToggleSalaryMode: () => void;
  onOpenInstall: () => void;
}

export const TopRateBar: React.FC<TopRateBarProps> = ({
  rateState,
  isRefreshing,
  isOnline,
  theme,
  mobileOS,
  isStandalone,
  showInstallTrigger,
  historyCount,
  historyOpen,
  salaryMode,
  onRefresh,
  onToggleTheme,
  onToggleHistory,
  onToggleSalaryMode,
  onOpenInstall,
}) => {
  const isPhone = mobileOS === 'ios' || mobileOS === 'android';
  const ageText = isOnline ? formatRelativeAge(rateState.updatedAt) : 'Offline · cached';

  return (
    <header className="top-bar" role="banner">
      <div className="top-bar-inner">
        <div
          className="rate-pill"
          title={`USD₹ · ${rateState.source} · 1 USD = ₹${rateState.rate.toFixed(4)} (${ageText})`}
        >
          <span className="brand-chip" aria-hidden="true">
            $₹
          </span>
          <span
            className={`status-dot ${isOnline && !rateState.isCached ? 'live' : 'cached'}`}
            aria-hidden="true"
          />
          <span className="rate-text">
            1$ <span className="rate-eq">=</span> ₹{rateState.rate.toFixed(2)}
          </span>
          <button
            type="button"
            className={`icon-btn refresh-btn ${isRefreshing ? 'spinning' : ''}`}
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh live USD to INR rate"
            title={`Refresh rate (${ageText})`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
          </button>
        </div>

        <div className="top-actions">
          {isPhone && !isStandalone && showInstallTrigger && (
            <button
              type="button"
              className="icon-btn top-icon-btn"
              onClick={onOpenInstall}
              aria-label="Install app on phone"
              title="Install on phone"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <rect x="6" y="2" width="12" height="20" rx="2.5" />
                <path d="M12 8v6M9.5 11.5 12 14l2.5-2.5" />
              </svg>
            </button>
          )}

          <button
            type="button"
            className={`icon-btn top-icon-btn hourly-btn ${salaryMode ? 'active' : ''}`}
            onClick={onToggleSalaryMode}
            aria-label="Hourly to monthly salary calculator"
            aria-pressed={salaryMode}
            title="$/hr → Monthly INR"
          >
            <span className="hourly-glyph" aria-hidden="true">$/h</span>
          </button>

          <button
            type="button"
            className={`icon-btn top-icon-btn ${historyOpen ? 'active' : ''}`}
            onClick={onToggleHistory}
            aria-label="Recent calculations"
            aria-expanded={historyOpen}
            title="History"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
              <path d="M12 7v5l3 2" />
            </svg>
            {historyCount > 0 && <span className="history-dot" aria-hidden="true" />}
          </button>

          <button
            type="button"
            className="icon-btn top-icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light' : 'Dark'}
          >
            {theme === 'dark' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
