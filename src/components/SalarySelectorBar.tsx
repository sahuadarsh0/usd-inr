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
    e.stopPropagation();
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

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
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

interface ScrubCellProps {
  value: number;
  unitLabel: string;
  title: string;
  ariaLabel: string;
  stepSize: number;
  min: number;
  max: number;
  editable?: boolean;
  onChange: (next: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
}

const ScheduleCell: React.FC<ScrubCellProps> = ({
  value,
  unitLabel,
  title,
  ariaLabel,
  stepSize,
  min,
  max,
  editable = true,
  onChange,
  decreaseLabel,
  increaseLabel,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [scrubbing, setScrubbing] = useState(false);
  const scrubRef = useRef<{
    active: boolean;
    dragging: boolean;
    startX: number;
    startVal: number;
  }>({ active: false, dragging: false, startX: 0, startVal: value });

  const formatted = formatCompactNum(value);
  const popKey = formatted;

  const startEditing = () => {
    if (!editable) return;
    setEditing(true);
    setDraft(formatted);
  };

  const handleDraftChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
    setDraft(normalized);

    if (!normalized) return;
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      onChange(Math.min(max, Math.max(0, parsed)));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editing) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    scrubRef.current = {
      active: true,
      dragging: false,
      startX: e.clientX,
      startVal: value,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = scrubRef.current;
    if (!s.active) return;
    const dx = e.clientX - s.startX;
    if (!s.dragging && Math.abs(dx) > 6) {
      s.dragging = true;
      setScrubbing(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    if (s.dragging) {
      const steps = Math.round(dx / 12);
      const rawNext = s.startVal + steps * stepSize;
      const clamped = Math.min(max, Math.max(min, Math.round(rawNext * 10) / 10));
      if (clamped !== value) {
        onChange(clamped);
      }
    }
  };

  const endScrub = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrubRef.current.dragging) {
      e.preventDefault();
      try {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
    }
    scrubRef.current.active = false;
    scrubRef.current.dragging = false;
    setScrubbing(false);
  };

  return (
    <div
      className={`sched-cell ${scrubbing ? 'scrubbing' : ''}`}
      title={`${title} · tap or drag`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endScrub}
      onPointerCancel={endScrub}
    >
      <div className="sched-row">
        <RepeatStepButton
          label="−"
          ariaLabel={decreaseLabel}
          onStep={() => onChange(Math.max(min, Math.round((value - stepSize) * 10) / 10))}
        />

        {editable ? (
          <input
            type="text"
            inputMode="decimal"
            pattern="[0-9.]*"
            aria-label={ariaLabel}
            className="sched-num-input"
            data-pop={popKey}
            value={editing ? draft : formatted}
            onFocus={startEditing}
            onChange={(e) => handleDraftChange(e.target.value)}
            onBlur={() => setEditing(false)}
          />
        ) : (
          <span
            key={popKey}
            className="sched-num-static"
            aria-label={`${formatted} ${unitLabel}`}
          >
            {formatted}
          </span>
        )}

        <RepeatStepButton
          label="+"
          ariaLabel={increaseLabel}
          onStep={() => onChange(Math.min(max, Math.round((value + stepSize) * 10) / 10))}
        />
      </div>

      <span className="sched-cell-unit" aria-hidden="true">
        {unitLabel}
      </span>
    </div>
  );
};

export const SalarySelectorBar: React.FC<SalarySelectorBarProps> = ({
  hoursPerWeek,
  daysPerWeek,
  onChangeHours,
  onChangeDailyHours,
  onChangeDays,
}) => {
  const hoursPerDay = daysPerWeek > 0 ? hoursPerWeek / daysPerWeek : 0;

  return (
    <section className="salary-bar" aria-label="Weekly schedule">
      <ScheduleCell
        value={hoursPerWeek}
        unitLabel="h / wk"
        title="Hours per week"
        ariaLabel="Hours per week"
        stepSize={1}
        min={1}
        max={168}
        onChange={onChangeHours}
        decreaseLabel="Decrease hours per week"
        increaseLabel="Increase hours per week"
      />

      <ScheduleCell
        value={hoursPerDay}
        unitLabel="h / day"
        title="Hours per day"
        ariaLabel="Hours per day"
        stepSize={0.5}
        min={0.5}
        max={24}
        onChange={onChangeDailyHours}
        decreaseLabel="Decrease daily hours"
        increaseLabel="Increase daily hours"
      />

      <ScheduleCell
        value={daysPerWeek}
        unitLabel="d / wk"
        title="Workdays per week"
        ariaLabel="Days per week"
        stepSize={1}
        min={1}
        max={7}
        editable={false}
        onChange={onChangeDays}
        decreaseLabel="Decrease days per week"
        increaseLabel="Increase days per week"
      />
    </section>
  );
};
