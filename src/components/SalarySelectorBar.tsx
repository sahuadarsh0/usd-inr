import React, { useEffect, useRef, useState } from 'react';

interface SalarySelectorBarProps {
  hoursPerWeek: number;
  daysPerWeek: number;
  onChangeHours: (hours: number) => void;
  onChangeDailyHours: (dailyHours: number) => void;
  onChangeDays: (days: number) => void;
}

interface RepeatStepButtonProps {
  label: string;
  ariaLabel: string;
  onStep: () => void;
}

const RepeatStepButton: React.FC<RepeatStepButtonProps> = ({
  label,
  ariaLabel,
  onStep,
}) => {
  const stepRef = useRef(onStep);
  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const pointerActiveRef = useRef(false);

  useEffect(() => {
    stepRef.current = onStep;
  }, [onStep]);

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => stop, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    pointerActiveRef.current = true;
    stepRef.current();
    stop();

    let ticks = 0;
    timerRef.current = window.setTimeout(() => {
      intervalRef.current = window.setInterval(() => {
        ticks += 1;
        stepRef.current();
        if (ticks === 8 && intervalRef.current !== null) {
          window.clearInterval(intervalRef.current);
          intervalRef.current = window.setInterval(() => stepRef.current(), 45);
        }
      }, 85);
    }, 340);
  };

  const handleClick = () => {
    // Keyboard / programmatic click fallback when pointerDown wasn't used
    if (pointerActiveRef.current) {
      pointerActiveRef.current = false;
      return;
    }
    stepRef.current();
  };

  return (
    <button
      type="button"
      className="step-btn"
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={handleClick}
    >
      {label}
    </button>
  );
};

function formatCompactNum(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export const SalarySelectorBar: React.FC<SalarySelectorBarProps> = ({
  hoursPerWeek,
  daysPerWeek,
  onChangeHours,
  onChangeDailyHours,
  onChangeDays,
}) => {
  const [editingField, setEditingField] = useState<'weekly' | 'daily' | null>(null);
  const [draft, setDraft] = useState<string>('');

  const hoursPerDay = daysPerWeek > 0 ? hoursPerWeek / daysPerWeek : 0;

  const startEditing = (field: 'weekly' | 'daily', currentVal: number) => {
    setEditingField(field);
    setDraft(formatCompactNum(currentVal));
  };

  const handleDraftChange = (field: 'weekly' | 'daily', raw: string) => {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
    setDraft(normalized);

    if (!normalized) return;
    const val = Number(normalized);
    if (Number.isFinite(val)) {
      if (field === 'weekly') {
        onChangeHours(Math.min(168, val));
      } else {
        onChangeDailyHours(Math.min(24, val));
      }
    }
  };

  const commitDraft = () => {
    setEditingField(null);
  };

  const weeklyDisplay =
    editingField === 'weekly' ? draft : formatCompactNum(hoursPerWeek);
  const dailyDisplay =
    editingField === 'daily' ? draft : formatCompactNum(hoursPerDay);

  return (
    <section className="salary-bar" aria-label="Weekly schedule">
      {/* Hours per week */}
      <div className="sched-group" title="Hours per week">
        <RepeatStepButton
          label="−"
          ariaLabel="Decrease hours per week"
          onStep={() => onChangeHours(Math.max(1, Math.round((hoursPerWeek - 1) * 10) / 10))}
        />
        <label className="sched-value-wrap">
          <input
            type="text"
            inputMode="decimal"
            pattern="[0-9.]*"
            aria-label="Hours per week"
            className="sched-input"
            value={weeklyDisplay}
            placeholder="40"
            onFocus={() => startEditing('weekly', hoursPerWeek)}
            onChange={(e) => handleDraftChange('weekly', e.target.value)}
            onBlur={commitDraft}
          />
          <span className="sched-unit">h/w</span>
        </label>
        <RepeatStepButton
          label="+"
          ariaLabel="Increase hours per week"
          onStep={() => onChangeHours(Math.min(168, Math.round((hoursPerWeek + 1) * 10) / 10))}
        />
      </div>

      {/* Daily hours */}
      <div className="sched-group sched-group-daily" title="Hours per day">
        <RepeatStepButton
          label="−"
          ariaLabel="Decrease daily hours"
          onStep={() => onChangeDailyHours(Math.max(0.5, Math.round((hoursPerDay - 0.5) * 10) / 10))}
        />
        <label className="sched-value-wrap">
          <input
            type="text"
            inputMode="decimal"
            pattern="[0-9.]*"
            aria-label="Hours per day"
            className="sched-input sched-input-sm"
            value={dailyDisplay}
            placeholder="8"
            onFocus={() => startEditing('daily', hoursPerDay)}
            onChange={(e) => handleDraftChange('daily', e.target.value)}
            onBlur={commitDraft}
          />
          <span className="sched-unit">h/d</span>
        </label>
        <RepeatStepButton
          label="+"
          ariaLabel="Increase daily hours"
          onStep={() => onChangeDailyHours(Math.min(24, Math.round((hoursPerDay + 0.5) * 10) / 10))}
        />
      </div>

      {/* Days per week */}
      <div className="sched-group" title="Workdays per week">
        <RepeatStepButton
          label="−"
          ariaLabel="Decrease days per week"
          onStep={() => onChangeDays(Math.max(1, daysPerWeek - 1))}
        />
        <span className="sched-days-readout" aria-label={`${daysPerWeek} days per week`}>
          {daysPerWeek}<span className="sched-unit">d/w</span>
        </span>
        <RepeatStepButton
          label="+"
          ariaLabel="Increase days per week"
          onStep={() => onChangeDays(Math.min(7, daysPerWeek + 1))}
        />
      </div>
    </section>
  );
};
