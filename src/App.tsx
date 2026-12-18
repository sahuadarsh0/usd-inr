import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalculatorDisplay } from './components/CalculatorDisplay';
import { Keypad, type KeyAction } from './components/Keypad';
import { MobileInstallPrompt, type BeforeInstallPromptEvent } from './components/MobileInstallPrompt';
import { RecentTape, type HistoryEntry } from './components/RecentTape';
import { SalarySelectorBar } from './components/SalarySelectorBar';
import { TopRateBar } from './components/TopRateBar';
import {
  evaluateExpression,
  formatCalculatorNumber,
  sanitizeCalculatorInput,
} from './utils/calculator';
import {
  fetchLiveUsdToInr,
  loadCachedRate,
  type ExchangeRateState,
} from './utils/currency';
import {
  detectMobileOS,
  isStandalonePWA,
  isTouchDevice,
} from './utils/platform';
import { calculateSalaryBreakdown } from './utils/salary';

const HISTORY_STORAGE_KEY = 'usdinr_history_v1';
const THEME_STORAGE_KEY = 'usdinr_theme_v1';
const INSTALL_DISMISSED_KEY = 'usdinr_install_dismissed_at';
const SCHEDULE_STORAGE_KEY = 'usdinr_salary_schedule_v1';

function loadSchedule(): { hoursPerWeek: number; daysPerWeek: number } {
  try {
    const raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const h = Number(parsed?.hoursPerWeek);
      const d = Number(parsed?.daysPerWeek);
      if (Number.isFinite(h) && h > 0 && h <= 168 && Number.isFinite(d) && d >= 1 && d <= 7) {
        return { hoursPerWeek: h, daysPerWeek: d };
      }
    }
  } catch {
    // ignore
  }
  return { hoursPerWeek: 40, daysPerWeek: 5 };
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 15) : [];
  } catch {
    return [];
  }
}

function wasInstallRecentlyDismissed(): boolean {
  try {
    const raw = localStorage.getItem(INSTALL_DISMISSED_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    // Re-prompt only after 7 days unless manually clicked via top bar Install pill
    return Number.isFinite(ts) && Date.now() - ts < 7 * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function App() {
  const [expression, setExpression] = useState<string>('');
  const [rateState, setRateState] = useState<ExchangeRateState>(() => loadCachedRate());
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [salaryMode, setSalaryMode] = useState<boolean>(false);
  const [schedule, setSchedule] = useState(loadSchedule);
  const [osKeyboardEnabled, setOsKeyboardEnabled] = useState<boolean>(false);

  // Mobile PWA detection & install prompt state
  const [mobileOS, setMobileOS] = useState(() => detectMobileOS());
  const [isStandalone, setIsStandalone] = useState(() => isStandalonePWA());
  const [isTouch, setIsTouch] = useState(() => isTouchDevice());
  const [installVisible, setInstallVisible] = useState<boolean>(() => !wasInstallRecentlyDismissed());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => (window.__usdinrDeferredPrompt as BeforeInstallPromptEvent | null) ?? null
  );
  const [, setAgeTick] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);

  // Sync theme attribute and browser theme-color meta tag
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0C0E0B' : '#163300');
    }
  }, [theme]);

  // Persist history & schedule
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedule));
    } catch {
      // ignore
    }
  }, [schedule]);

  // Refresh live exchange rate
  const refreshRate = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const next = await fetchLiveUsdToInr();
      setRateState(next);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const syncRate = async () => {
      if (!active) return;
      setIsRefreshing(true);
      try {
        const next = await fetchLiveUsdToInr();
        if (active) setRateState(next);
      } finally {
        if (active) setIsRefreshing(false);
      }
    };

    void syncRate();

    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void syncRate();
      }
    }, 5 * 60 * 1000);

    const ageTimer = window.setInterval(() => {
      setAgeTick((t) => t + 1);
    }, 30 * 1000);

    const handleOnline = () => {
      setIsOnline(true);
      void syncRate();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.clearInterval(ageTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Listen for PWA install events & media display-mode changes
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      window.__usdinrDeferredPrompt = e;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsStandalone(true);
      setInstallVisible(false);
      setDeferredPrompt(null);
      window.__usdinrDeferredPrompt = null;
    };

    const mql = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayModeChange = () => {
      setIsStandalone(isStandalonePWA());
    };

    const onResize = () => {
      setMobileOS(detectMobileOS());
      setIsTouch(isTouchDevice());
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('resize', onResize);
    mql?.addEventListener?.('change', onDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('resize', onResize);
      mql?.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  const evalResult = useMemo(() => evaluateExpression(expression), [expression]);

  const handleExpressionChange = useCallback((raw: string) => {
    setExpression(sanitizeCalculatorInput(raw));
  }, []);

  const handleClear = useCallback(() => {
    setExpression('');
  }, []);

  const handleCommit = useCallback(() => {
    if (evalResult.error || evalResult.value === null) return;

    const cleanNum = formatCalculatorNumber(evalResult.value);
    const salary = salaryMode
      ? calculateSalaryBreakdown(
          evalResult.value,
          schedule.hoursPerWeek,
          schedule.daysPerWeek,
          rateState.rate
        )
      : null;

    const usdTotal = salary ? salary.monthlyUsd : evalResult.value;
    const inr = salary ? salary.monthlyInr : evalResult.value * rateState.rate;
    const labelExpr = salary
      ? `${expression || cleanNum}/h × ${schedule.hoursPerWeek}h/w`
      : expression || cleanNum;

    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression: labelExpr,
      usd: usdTotal,
      inr,
      rate: rateState.rate,
      timestamp: Date.now(),
    };

    setHistory((prev) => {
      if (prev[0] && prev[0].expression === entry.expression && Math.abs(prev[0].usd - entry.usd) < 1e-6) {
        return prev;
      }
      return [entry, ...prev].slice(0, 15);
    });

    setExpression(cleanNum);
  }, [evalResult, expression, rateState.rate, salaryMode, schedule]);

  const handleToggleSalaryMode = () => {
    setSalaryMode((prev) => {
      const next = !prev;
      if (next && !expression) {
        setExpression('40');
      }
      return next;
    });
  };

  const handleChangeDays = (nextDays: number) => {
    setSchedule((prev) => {
      const hpd = prev.daysPerWeek > 0 ? prev.hoursPerWeek / prev.daysPerWeek : 8;
      const scaledHours = Math.max(1, Math.min(168, Math.round(hpd * nextDays * 10) / 10));
      return { hoursPerWeek: scaledHours, daysPerWeek: nextDays };
    });
  };

  const handleKeypadAction = useCallback(
    (action: KeyAction) => {
      if (action.kind === 'clear') {
        handleClear();
        return;
      }

      if (action.kind === 'equals') {
        handleCommit();
        return;
      }

      const el = inputRef.current;
      const start = el?.selectionStart ?? expression.length;
      const end = el?.selectionEnd ?? expression.length;

      if (action.kind === 'backspace') {
        let next = expression;
        let nextCursor = start;
        if (start !== end) {
          next = expression.slice(0, start) + expression.slice(end);
          nextCursor = start;
        } else if (start > 0) {
          next = expression.slice(0, start - 1) + expression.slice(start);
          nextCursor = start - 1;
        }
        const sanitized = sanitizeCalculatorInput(next);
        setExpression(sanitized);
        requestAnimationFrame(() => {
          if (el && document.activeElement === el) {
            el.setSelectionRange(nextCursor, nextCursor);
          }
        });
        return;
      }

      if (action.kind === 'char') {
        const before = expression.slice(0, start);
        const after = expression.slice(end);
        const candidate = before + action.value + after;
        const sanitized = sanitizeCalculatorInput(candidate);
        setExpression(sanitized);
        requestAnimationFrame(() => {
          if (el && document.activeElement === el) {
            const delta = sanitized.length - expression.length;
            const pos = Math.max(0, start + delta);
            el.setSelectionRange(pos, pos);
          }
        });
      }
    },
    [expression, handleClear, handleCommit]
  );

  const handleDismissInstall = () => {
    setInstallVisible(false);
    try {
      localStorage.setItem(INSTALL_DISMISSED_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  const handleOpenInstall = () => {
    setInstallVisible(true);
    try {
      localStorage.removeItem(INSTALL_DISMISSED_KEY);
    } catch {
      // ignore
    }
  };

  const handleInstalled = () => {
    setIsStandalone(true);
    setInstallVisible(false);
  };

  return (
    <div className="app-shell">
      <TopRateBar
        rateState={rateState}
        isRefreshing={isRefreshing}
        isOnline={isOnline}
        theme={theme}
        mobileOS={mobileOS}
        isStandalone={isStandalone}
        showInstallTrigger={!installVisible}
        historyCount={history.length}
        historyOpen={historyOpen}
        salaryMode={salaryMode}
        onRefresh={refreshRate}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onToggleHistory={() => setHistoryOpen((v) => !v)}
        onToggleSalaryMode={handleToggleSalaryMode}
        onOpenInstall={handleOpenInstall}
      />

      <main className="workspace">
        <MobileInstallPrompt
          mobileOS={mobileOS}
          isStandalone={isStandalone}
          visible={installVisible}
          deferredPrompt={deferredPrompt}
          onDismiss={handleDismissInstall}
          onInstalled={handleInstalled}
        />

        {salaryMode && (
          <SalarySelectorBar
            hoursPerWeek={schedule.hoursPerWeek}
            daysPerWeek={schedule.daysPerWeek}
            onChangeHours={(h) => setSchedule((s) => ({ ...s, hoursPerWeek: h }))}
            onChangeDays={handleChangeDays}
          />
        )}

        <CalculatorDisplay
          expression={expression}
          evalResult={evalResult}
          rate={rateState.rate}
          salaryMode={salaryMode}
          hoursPerWeek={schedule.hoursPerWeek}
          daysPerWeek={schedule.daysPerWeek}
          isTouch={isTouch}
          osKeyboardEnabled={osKeyboardEnabled}
          onToggleOsKeyboard={() => setOsKeyboardEnabled((v) => !v)}
          onChangeExpression={handleExpressionChange}
          onCommit={handleCommit}
          onClear={handleClear}
          onQuickPreset={(val) => setExpression(val)}
          inputRef={inputRef}
        />

        <Keypad onKey={handleKeypadAction} />
      </main>

      <RecentTape
        open={historyOpen}
        entries={history}
        onSelect={(entry) => {
          const hourlyMatch = entry.expression.match(/^([^/]+)\/h\s×/);
          if (hourlyMatch) {
            setSalaryMode(true);
            setExpression(hourlyMatch[1]);
          } else {
            setSalaryMode(false);
            setExpression(entry.expression);
          }
        }}
        onClearHistory={() => setHistory([])}
        onClose={() => setHistoryOpen(false)}
      />
    </div>
  );
}

export default App;
