import React from 'react';

interface SalarySelectorBarProps {
  hoursPerWeek: number;
  daysPerWeek: number;
  onChangeHours: (hours: number) => void;
  onChangeDays: (days: number) => void;
}

export const SalarySelectorBar: React.FC<SalarySelectorBarProps> = ({
  hoursPerWeek,
  daysPerWeek,
  onChangeHours,
  onChangeDays,
}) => {
  const handleHoursInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^0-9.]/g, '');
    if (!cleaned) {
      onChangeHours(0);
      return;
    }
    const val = Number(cleaned);
    if (Number.isFinite(val)) {
      onChangeHours(Math.min(168, val));
    }
  };

  const hoursPerDay = daysPerWeek > 0 ? hoursPerWeek / daysPerWeek : 0;
  const formattedHpd = Number.isInteger(hoursPerDay)
    ? `${hoursPerDay}`
    : hoursPerDay.toFixed(1);

  return (
    <section className="salary-bar" aria-label="Weekly schedule">
      {/* Hours per week selector */}
      <div className="sched-group" title="Hours per week">
        <button
          type="button"
          className="step-btn"
          onClick={() => onChangeHours(Math.max(1, hoursPerWeek - 1))}
          aria-label="Decrease hours per week"
        >
          −
        </button>
        <label className="sched-value-wrap">
          <input
            type="text"
            inputMode="decimal"
            pattern="[0-9.]*"
            aria-label="Hours per week"
            className="sched-input"
            value={hoursPerWeek === 0 ? '' : String(hoursPerWeek)}
            placeholder="40"
            onChange={handleHoursInput}
          />
          <span className="sched-unit">h/w</span>
        </label>
        <button
          type="button"
          className="step-btn"
          onClick={() => onChangeHours(Math.min(168, hoursPerWeek + 1))}
          aria-label="Increase hours per week"
        >
          +
        </button>
      </div>

      <span className="sched-hpd" title="Average hours per workday">
        {formattedHpd}h/d
      </span>

      {/* Days per week selector */}
      <div className="sched-group" title="Workdays per week">
        <button
          type="button"
          className="step-btn"
          onClick={() => onChangeDays(Math.max(1, daysPerWeek - 1))}
          aria-label="Decrease days per week"
        >
          −
        </button>
        <span className="sched-days-readout" aria-label={`${daysPerWeek} days per week`}>
          {daysPerWeek}<span className="sched-unit">d/w</span>
        </span>
        <button
          type="button"
          className="step-btn"
          onClick={() => onChangeDays(Math.min(7, daysPerWeek + 1))}
          aria-label="Increase days per week"
        >
          +
        </button>
      </div>
    </section>
  );
};
